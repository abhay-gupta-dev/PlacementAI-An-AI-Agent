"""Persist interview recordings and assistant documents and conversations."""
from alembic import op
import sqlalchemy as sa

revision = "20261210_0004"
down_revision = "20261210_0003"
branch_labels = None
depends_on = None


def upgrade():
    op.create_table("interview_recordings",
        sa.Column("id", sa.Integer(), primary_key=True),
        sa.Column("session_id", sa.Integer(), sa.ForeignKey("interview_sessions.id", ondelete="CASCADE"), nullable=False),
        sa.Column("media_type", sa.String(80), nullable=False),
        sa.Column("content", sa.LargeBinary(), nullable=False),
        sa.Column("created_at", sa.DateTime(timezone=True), server_default=sa.func.now(), nullable=False))
    op.create_index("ix_interview_recordings_session_id", "interview_recordings", ["session_id"])
    op.create_table("assistant_documents",
        sa.Column("id", sa.Integer(), primary_key=True),
        sa.Column("user_id", sa.Integer(), sa.ForeignKey("users.id", ondelete="CASCADE"), nullable=False),
        sa.Column("name", sa.String(255), nullable=False),
        sa.Column("chunks", sa.JSON(), nullable=False),
        sa.Column("created_at", sa.DateTime(timezone=True), server_default=sa.func.now(), nullable=False))
    op.create_index("ix_assistant_documents_user_id", "assistant_documents", ["user_id"])
    op.create_table("assistant_conversations",
        sa.Column("id", sa.Integer(), primary_key=True),
        sa.Column("user_id", sa.Integer(), sa.ForeignKey("users.id", ondelete="CASCADE"), nullable=False),
        sa.Column("title", sa.String(160), nullable=False),
        sa.Column("messages", sa.JSON(), nullable=False),
        sa.Column("created_at", sa.DateTime(timezone=True), server_default=sa.func.now(), nullable=False))
    op.create_index("ix_assistant_conversations_user_id", "assistant_conversations", ["user_id"])


def downgrade():
    op.drop_table("assistant_conversations")
    op.drop_table("assistant_documents")
    op.drop_table("interview_recordings")
