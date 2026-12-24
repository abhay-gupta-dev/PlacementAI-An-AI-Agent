"""Add shared PDF notes and profile links."""
from alembic import op
import sqlalchemy as sa

revision = "20261210_0005"
down_revision = "20261210_0004"
branch_labels = None
depends_on = None


def upgrade():
    op.add_column("users", sa.Column("profile_links", sa.JSON(), nullable=False, server_default=sa.text("'[]'")))
    op.create_table("shared_notes",
        sa.Column("id", sa.Integer(), primary_key=True),
        sa.Column("user_id", sa.Integer(), sa.ForeignKey("users.id", ondelete="CASCADE"), nullable=False),
        sa.Column("title", sa.String(160), nullable=False),
        sa.Column("subject", sa.String(100), nullable=False),
        sa.Column("description", sa.Text(), nullable=False),
        sa.Column("filename", sa.String(255), nullable=False),
        sa.Column("content", sa.LargeBinary(), nullable=False),
        sa.Column("created_at", sa.DateTime(timezone=True), server_default=sa.func.now(), nullable=False))
    op.create_index("ix_shared_notes_user_id", "shared_notes", ["user_id"])
    op.create_index("ix_shared_notes_subject", "shared_notes", ["subject"])


def downgrade():
    op.drop_table("shared_notes")
    op.drop_column("users", "profile_links")
