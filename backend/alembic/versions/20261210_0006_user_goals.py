"""Store placement goals created with user confirmation."""
from alembic import op
import sqlalchemy as sa

revision = "20261210_0006"
down_revision = "20261210_0005"
branch_labels = None
depends_on = None


def upgrade():
    op.create_table("user_goals",
        sa.Column("id", sa.Integer(), primary_key=True),
        sa.Column("user_id", sa.Integer(), sa.ForeignKey("users.id", ondelete="CASCADE"), nullable=False),
        sa.Column("goal", sa.String(240), nullable=False),
        sa.Column("target_role", sa.String(160), nullable=False),
        sa.Column("target_date", sa.Date(), nullable=True),
        sa.Column("priority", sa.String(16), nullable=False),
        sa.Column("created_at", sa.DateTime(timezone=True), server_default=sa.func.now(), nullable=False))
    op.create_index("ix_user_goals_user_id", "user_goals", ["user_id"])


def downgrade():
    op.drop_table("user_goals")
