"""初始化数据库 —— 建表（在启动服务前执行）"""
import sys
import os

# 确保项目根目录在 path 中
sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))

from database import Base, sync_engine, ensure_columns


def init_database():
    """创建所有表"""
    print("正在初始化数据库...")
    Base.metadata.create_all(bind=sync_engine)
    ensure_columns()
    print("✅ 数据库表已创建完成")

    # 列出创建的表
    tables = Base.metadata.tables.keys()
    for t in tables:
        print(f"   - {t}")
    print(f"   共 {len(tables)} 张表")


if __name__ == "__main__":
    init_database()
