"""Add a profile photo to user accounts."""
from alembic import op
import sqlalchemy as sa

revision = "20261210_0009"
down_revision = "20261210_0008"
branch_labels = None
depends_on = None


def upgrade():
    op.add_column("users", sa.Column("profile_photo", sa.Text(), nullable=True))


def downgrade():
    op.drop_column("users", "profile_photo")
