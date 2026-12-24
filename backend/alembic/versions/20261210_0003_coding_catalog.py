"""Add normalized external coding catalog.

Revision ID: 20261210_0003
Revises: 20261210_0002
"""
from alembic import op
import sqlalchemy as sa

revision = "20261210_0003"
down_revision = "20261210_0002"
branch_labels = None
depends_on = None


def upgrade():
    op.create_table(
        "catalog_problems",
        sa.Column("id", sa.Integer(), primary_key=True),
        sa.Column("provider", sa.String(40), nullable=False),
        sa.Column("external_id", sa.String(100), nullable=False),
        sa.Column("title", sa.String(300), nullable=False),
        sa.Column("difficulty", sa.String(24)),
        sa.Column("rating", sa.Integer()),
        sa.Column("topic_tags", sa.JSON(), nullable=False),
        sa.Column("source_url", sa.String(500), nullable=False),
        sa.Column("content_license", sa.String(80), nullable=False),
        sa.Column("last_synced_at", sa.DateTime(timezone=True), nullable=False),
        sa.Column("created_at", sa.DateTime(timezone=True), nullable=False, server_default=sa.func.now()),
        sa.Column("updated_at", sa.DateTime(timezone=True), nullable=False, server_default=sa.func.now()),
        sa.UniqueConstraint("provider", "external_id", name="uq_catalog_provider_external"),
    )
    op.create_index("ix_catalog_problems_provider", "catalog_problems", ["provider"])
    op.create_index("ix_catalog_problems_difficulty", "catalog_problems", ["difficulty"])


def downgrade():
    op.drop_table("catalog_problems")
