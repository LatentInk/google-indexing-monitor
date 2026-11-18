"""Classify previously discovered URLs."""

from alembic import op
import sqlalchemy as sa

from app.url_types import classify_url

revision = "7e89ad3b102c"
down_revision = "26028d76572f"
branch_labels = None
depends_on = None

def upgrade():
    connection = op.get_bind()
    pages = sa.table("pages", sa.column("id"), sa.column("url"), sa.column("source"), sa.column("kind"))
    statement = pages.update().where(pages.c.id == sa.bindparam("page_id")).values(kind=sa.bindparam("new_kind"))
    last_id = 0
    while True:
        rows = connection.execute(sa.select(pages).where(pages.c.id > last_id).order_by(pages.c.id).limit(1000)).all()
        if not rows:
            break
        changes = []
        for row in rows:
            kind = classify_url(row.url, row.source, row.kind)
            if kind != row.kind:
                changes.append({"page_id": row.id, "new_kind": kind})
        if changes:
            connection.execute(statement, changes)
        last_id = rows[-1].id

def downgrade():
    op.execute("UPDATE pages SET kind = 'Unknown' WHERE kind NOT IN ('Post', 'Page')")

