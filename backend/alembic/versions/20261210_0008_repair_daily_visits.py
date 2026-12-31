"""Restore the attendance table if a deployed database is missing it."""
from alembic import op
import sqlalchemy as sa

revision = "20261210_0008"
down_revision = "20261210_0007"
branch_labels = None
depends_on = None


def upgrade():
    bind = op.get_bind()
    if "daily_visits" not in sa.inspect(bind).get_table_names():
        op.create_table(
            "daily_visits",
            sa.Column("id", sa.Integer(), primary_key=True),
            sa.Column("user_id", sa.Integer(), sa.ForeignKey("users.id", ondelete="CASCADE"), nullable=False),
            sa.Column("visit_date", sa.Date(), nullable=False),
            sa.Column("created_at", sa.DateTime(timezone=True), server_default=sa.func.now(), nullable=False),
            sa.UniqueConstraint("user_id", "visit_date", name="uq_daily_visits_user_date"),
        )
        op.create_index("ix_daily_visits_user_id", "daily_visits", ["user_id"])


def downgrade():
    # This repair may have found an existing table. Preserve attendance data.
    pass
