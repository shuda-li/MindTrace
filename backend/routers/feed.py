"""喂食接口 —— POST /api/feed"""
import json
import logging
from datetime import datetime

from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from database import get_db
from database.schema import Session as SessionModel

logger = logging.getLogger(__name__)
router = APIRouter(prefix="/api", tags=["feed"])


class FeedRequest(BaseModel):
    record_id: str
    food_type: str


class FeedResponse(BaseModel):
    success: bool
    new_energy: int
    new_feed_count: int
    message: str


FOOD_ENERGY = {
    "grain": 15,
    "star_candy": 25,
    "comfort_water": 10,
    "courage_fruit": 30,
}

FOOD_MESSAGE = {
    "grain": "谢谢你陪我 🌾",
    "star_candy": "今天真开心！🌟",
    "comfort_water": "你总是这么温柔 💧",
    "courage_fruit": "我会勇敢的！🔥",
}


@router.post("/feed", response_model=FeedResponse)
async def feed_pet(request: FeedRequest, db: AsyncSession = Depends(get_db)):
    """喂食小宠物，增加能量值"""
    result = await db.execute(
        select(SessionModel).where(SessionModel.id == request.record_id)
    )
    record = result.scalar_one_or_none()

    if not record:
        raise HTTPException(status_code=404, detail="记录不存在")

    energy_add = FOOD_ENERGY.get(request.food_type, 10)
    old_energy = record.energy or 0

    if old_energy >= 100:
        return FeedResponse(
            success=False,
            new_energy=100,
            new_feed_count=record.feed_count or 0,
            message="宠物已经饱饱的了 ✨",
        )

    new_energy = min(old_energy + energy_add, 100)

    record.energy = new_energy
    record.feed_count = (record.feed_count or 0) + 1
    record.last_feed_food = request.food_type
    record.last_feed_time = datetime.now()

    await db.commit()

    message = FOOD_MESSAGE.get(request.food_type, "谢谢你 ❤️")
    if new_energy == 100 and old_energy < 100:
        message = f"🎉 能量满了！{message}"

    return FeedResponse(
        success=True,
        new_energy=new_energy,
        new_feed_count=record.feed_count,
        message=message,
    )
