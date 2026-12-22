using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace BuzzUp.Infrastructure.Persistence.Migrations
{
    /// <inheritdoc />
    public partial class NotificationRealtimeSignals : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.Sql("""
            CREATE FUNCTION public.buzzup_notification_signal() RETURNS trigger
            LANGUAGE plpgsql SET search_path = public, pg_temp AS $function$
            DECLARE row_data jsonb; old_data jsonb; recipient uuid;
            BEGIN
              IF TG_OP = 'DELETE' THEN row_data := to_jsonb(OLD); ELSE row_data := to_jsonb(NEW); END IF;
              IF TG_OP = 'UPDATE' THEN old_data := to_jsonb(OLD); END IF;
              IF TG_TABLE_NAME = 'Notifications' THEN
                PERFORM pg_notify('buzzup_activity', row_data->>'RecipientId');
              ELSIF TG_TABLE_NAME IN ('Likes','Reposts') THEN
                SELECT "AuthorId" INTO recipient FROM "Posts" WHERE "Id" = (row_data->>'PostId')::uuid AND NOT "IsSample";
                IF recipient IS NOT NULL AND recipient <> (row_data->>'AccountId')::uuid THEN PERFORM pg_notify('buzzup_activity',recipient::text); END IF;
              ELSIF TG_TABLE_NAME = 'CommentLikes' THEN
                SELECT "AuthorId" INTO recipient FROM "Replies" WHERE "Id" = (row_data->>'CommentId')::uuid;
                IF recipient IS NOT NULL AND recipient <> (row_data->>'AccountId')::uuid THEN PERFORM pg_notify('buzzup_activity',recipient::text); END IF;
              ELSIF TG_TABLE_NAME = 'Follows' THEN
                PERFORM pg_notify('buzzup_activity',row_data->>'FolloweeId');
                PERFORM pg_notify('buzzup_activity',row_data->>'FollowerId');
              ELSIF TG_TABLE_NAME = 'Posts' THEN
                IF TG_OP = 'DELETE' OR old_data->'Withdrawn' IS DISTINCT FROM row_data->'Withdrawn'
                   OR old_data->'Audience' IS DISTINCT FROM row_data->'Audience' OR old_data->'Category' IS DISTINCT FROM row_data->'Category' THEN
                  FOR recipient IN SELECT DISTINCT "RecipientId" FROM "Notifications" WHERE "PostId" = (row_data->>'Id')::uuid
                  LOOP PERFORM pg_notify('buzzup_activity',recipient::text); END LOOP;
                END IF;
              ELSIF TG_TABLE_NAME = 'Replies' THEN
                IF TG_OP = 'DELETE' OR old_data->'Removed' IS DISTINCT FROM row_data->'Removed' THEN
                  FOR recipient IN SELECT DISTINCT "RecipientId" FROM "Notifications" WHERE "CommentId" = (row_data->>'Id')::uuid
                  LOOP PERFORM pg_notify('buzzup_activity',recipient::text); END LOOP;
                END IF;
              ELSIF TG_TABLE_NAME = 'Profiles' THEN
                IF old_data->'ShowRealName' IS DISTINCT FROM row_data->'ShowRealName' OR old_data->'FirstName' IS DISTINCT FROM row_data->'FirstName'
                   OR old_data->'LastName' IS DISTINCT FROM row_data->'LastName' OR old_data->'AvatarId' IS DISTINCT FROM row_data->'AvatarId' THEN
                  FOR recipient IN SELECT DISTINCT "RecipientId" FROM "Notifications" WHERE "ActorId" = (row_data->>'Id')::uuid
                  LOOP PERFORM pg_notify('buzzup_activity',recipient::text); END LOOP;
                END IF;
              ELSIF TG_TABLE_NAME = 'AspNetUsers' THEN
                IF old_data->'Status' IS DISTINCT FROM row_data->'Status' THEN
                  FOR recipient IN SELECT DISTINCT "RecipientId" FROM "Notifications" WHERE "ActorId" = (row_data->>'Id')::uuid
                  LOOP PERFORM pg_notify('buzzup_activity',recipient::text); END LOOP;
                END IF;
                IF old_data->'InAppNotifications' IS DISTINCT FROM row_data->'InAppNotifications'
                   OR old_data->'SecurityStamp' IS DISTINCT FROM row_data->'SecurityStamp' OR old_data->'Status' IS DISTINCT FROM row_data->'Status' THEN
                  PERFORM pg_notify('buzzup_activity',row_data->>'Id');
                END IF;
              END IF;
              IF TG_OP = 'DELETE' THEN RETURN OLD; ELSE RETURN NEW; END IF;
            END;
            $function$;
            CREATE TRIGGER buzzup_activity_change AFTER INSERT OR UPDATE OR DELETE ON "Notifications" FOR EACH ROW EXECUTE FUNCTION public.buzzup_notification_signal();
            CREATE TRIGGER buzzup_activity_change AFTER INSERT OR DELETE ON "Likes" FOR EACH ROW EXECUTE FUNCTION public.buzzup_notification_signal();
            CREATE TRIGGER buzzup_activity_change AFTER INSERT OR DELETE ON "Reposts" FOR EACH ROW EXECUTE FUNCTION public.buzzup_notification_signal();
            CREATE TRIGGER buzzup_activity_change AFTER INSERT OR DELETE ON "CommentLikes" FOR EACH ROW EXECUTE FUNCTION public.buzzup_notification_signal();
            CREATE TRIGGER buzzup_activity_change AFTER INSERT OR DELETE ON "Follows" FOR EACH ROW EXECUTE FUNCTION public.buzzup_notification_signal();
            CREATE TRIGGER buzzup_activity_change AFTER UPDATE OR DELETE ON "Posts" FOR EACH ROW EXECUTE FUNCTION public.buzzup_notification_signal();
            CREATE TRIGGER buzzup_activity_change AFTER UPDATE OR DELETE ON "Replies" FOR EACH ROW EXECUTE FUNCTION public.buzzup_notification_signal();
            CREATE TRIGGER buzzup_activity_change AFTER UPDATE ON "Profiles" FOR EACH ROW EXECUTE FUNCTION public.buzzup_notification_signal();
            CREATE TRIGGER buzzup_activity_change AFTER UPDATE ON "AspNetUsers" FOR EACH ROW EXECUTE FUNCTION public.buzzup_notification_signal();
            """);
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.Sql("""
            DROP TRIGGER IF EXISTS buzzup_activity_change ON "Notifications";
            DROP TRIGGER IF EXISTS buzzup_activity_change ON "Likes";
            DROP TRIGGER IF EXISTS buzzup_activity_change ON "Reposts";
            DROP TRIGGER IF EXISTS buzzup_activity_change ON "CommentLikes";
            DROP TRIGGER IF EXISTS buzzup_activity_change ON "Follows";
            DROP TRIGGER IF EXISTS buzzup_activity_change ON "Posts";
            DROP TRIGGER IF EXISTS buzzup_activity_change ON "Replies";
            DROP TRIGGER IF EXISTS buzzup_activity_change ON "Profiles";
            DROP TRIGGER IF EXISTS buzzup_activity_change ON "AspNetUsers";
            DROP FUNCTION IF EXISTS public.buzzup_notification_signal();
            """);
        }
    }
}
