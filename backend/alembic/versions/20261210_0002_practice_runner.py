"""Add candidate experience fields and code submission history.

Revision ID: 20261210_0002
Revises: 20261210_0001
"""
from alembic import op
import sqlalchemy as sa

revision = "20261210_0002"
down_revision = "20261210_0001"
branch_labels = None
depends_on = None


def _columns(table):
    return {column["name"] for column in sa.inspect(op.get_bind()).get_columns(table)}


def upgrade():
    user_columns = _columns("users")
    if "coding_level" not in user_columns:
        op.add_column("users", sa.Column("coding_level", sa.String(24), nullable=False, server_default="beginner"))
    if "experience_level" not in user_columns:
        op.add_column("users", sa.Column("experience_level", sa.String(24), nullable=False, server_default="student"))
    if "preferred_job_types" not in user_columns:
        op.add_column("users", sa.Column("preferred_job_types", sa.JSON(), nullable=False, server_default='["full_time", "internship"]'))
    tables = set(sa.inspect(op.get_bind()).get_table_names())
    if "practice_submissions" not in tables:
        op.create_table("practice_submissions", sa.Column("id", sa.Integer(), primary_key=True), sa.Column("user_id", sa.Integer(), sa.ForeignKey("users.id", ondelete="CASCADE"), nullable=False), sa.Column("problem_slug", sa.String(120), nullable=False), sa.Column("language", sa.String(16), nullable=False), sa.Column("source_code", sa.Text(), nullable=False), sa.Column("verdict", sa.String(32), nullable=False), sa.Column("passed_tests", sa.Integer(), nullable=False, server_default="0"), sa.Column("total_tests", sa.Integer(), nullable=False, server_default="0"), sa.Column("runtime_ms", sa.Integer()), sa.Column("created_at", sa.DateTime(timezone=True), nullable=False, server_default=sa.func.now()))
        op.create_index("ix_practice_submissions_user_id", "practice_submissions", ["user_id"])
        op.create_index("ix_practice_submissions_problem_slug", "practice_submissions", ["problem_slug"])


def downgrade():
    op.drop_table("practice_submissions")
    op.drop_column("users", "preferred_job_types")
    op.drop_column("users", "experience_level")
    op.drop_column("users", "coding_level")
