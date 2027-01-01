from django.db import migrations


class Migration(migrations.Migration):
    """The giveaway is over and its code is gone. The table store_goldenticket and its records stay."""

    dependencies = [
        ('store', '0033_branded_emails'),
    ]

    operations = [
        migrations.SeparateDatabaseAndState(state_operations=[migrations.DeleteModel(name='GoldenTicket')]),
    ]
