-- Local development maintenance only. The default outcome is ROLLBACK.
-- Match several fixture signatures together; inactivity/unverified email is never a criterion.
BEGIN;
SET LOCAL lock_timeout = '5s';
SET LOCAL statement_timeout = '30s';
LOCK TABLE "AspNetUsers", "Profiles", "Posts", "Replies", "Likes", "Saves",
    "Follows", "Reposts", "CommentLikes", "Notifications", "Outbox",
    "MediaAssets", "PostAttachments", "CommentAttachments", "AgreementReceipts"
    IN SHARE ROW EXCLUSIVE MODE;

CREATE TEMP TABLE buzzup_fixture_accounts ON COMMIT DROP AS
SELECT u."Id", p."Username"
FROM "AspNetUsers" u JOIN "Profiles" p ON p."Id" = u."Id"
WHERE u."UserName" = p."Username"
  AND u."Email" = p."Username" || '@example.invalid'
  AND (
    (u."PasswordHash" IS NULL AND (p."Username",p."FirstName",p."LastName") IN (
        ('aliciatorres','Alicia','Torres'), ('mateo.dev','Mateo','Ríos'),
        ('valentina','Valentina','Cruz'), ('sam.writes','Sam','Rivera')))
    OR (p."Username" ~ '^browsermx[a-z0-9]+$' AND p."FirstName" = 'HiddenBrowser' AND p."LastName" = 'Person')
    OR (p."Username" ~ '^mailmx[a-z0-9]+$' AND p."FirstName" = 'EmailBrowser' AND p."LastName" = 'Fixture')
    OR (p."Username" ~ '^review[0-9a-f]{10}$' AND p."FirstName" = 'Revisión' AND p."LastName" = 'Sintética')
  );
CREATE TEMP TABLE buzzup_fixture_posts ON COMMIT DROP AS
SELECT "Id" FROM "Posts" WHERE "AuthorId" IN (SELECT "Id" FROM buzzup_fixture_accounts);
CREATE TEMP TABLE buzzup_fixture_comments ON COMMIT DROP AS
SELECT "Id" FROM "Replies" WHERE "AuthorId" IN (SELECT "Id" FROM buzzup_fixture_accounts)
    OR "PostId" IN (SELECT "Id" FROM buzzup_fixture_posts);

-- Fail closed instead of orphaning a surviving conversation or deleting files blindly.
DO $cleanup$
BEGIN
    IF EXISTS (SELECT 1 FROM "Replies" WHERE "ParentId" IN (SELECT "Id" FROM buzzup_fixture_comments)
        AND "Id" NOT IN (SELECT "Id" FROM buzzup_fixture_comments)) THEN
        RAISE EXCEPTION 'A surviving comment replies to a fixture: review the thread before cleaning.';
    END IF;
    IF EXISTS (SELECT 1 FROM "MediaAssets" WHERE "OwnerId" IN (SELECT "Id" FROM buzzup_fixture_accounts)) THEN
        RAISE EXCEPTION 'A fixture owns uploaded files: review media and storage before cleaning.';
    END IF;
END $cleanup$;

-- Compare complete surviving rows, including private fields, without printing them.
CREATE TEMP TABLE buzzup_preserved_accounts ON COMMIT DROP AS
SELECT * FROM "AspNetUsers" WHERE "Id" NOT IN (SELECT "Id" FROM buzzup_fixture_accounts);
CREATE TEMP TABLE buzzup_preserved_profiles ON COMMIT DROP AS
SELECT * FROM "Profiles" WHERE "Id" NOT IN (SELECT "Id" FROM buzzup_fixture_accounts);
CREATE TEMP TABLE buzzup_preserved_posts ON COMMIT DROP AS
SELECT * FROM "Posts" WHERE "Id" NOT IN (SELECT "Id" FROM buzzup_fixture_posts);
CREATE TEMP TABLE buzzup_preserved_comments ON COMMIT DROP AS
SELECT * FROM "Replies" WHERE "Id" NOT IN (SELECT "Id" FROM buzzup_fixture_comments);

SELECT "Username" AS fixture_account FROM buzzup_fixture_accounts ORDER BY "Username";
SELECT (SELECT count(*) FROM buzzup_fixture_accounts) AS accounts_to_remove,
       (SELECT count(*) FROM buzzup_fixture_posts) AS posts_to_remove,
       (SELECT count(*) FROM buzzup_fixture_comments) AS comments_to_remove,
       (SELECT count(*) FROM buzzup_preserved_accounts) AS accounts_to_keep,
       (SELECT count(*) FROM buzzup_preserved_posts) AS posts_to_keep;

DELETE FROM "Notifications" WHERE "RecipientId" IN (SELECT "Id" FROM buzzup_fixture_accounts)
    OR "ActorId" IN (SELECT "Id" FROM buzzup_fixture_accounts)
    OR "PostId" IN (SELECT "Id" FROM buzzup_fixture_posts)
    OR "CommentId" IN (SELECT "Id" FROM buzzup_fixture_comments);
DELETE FROM "CommentLikes" WHERE "AccountId" IN (SELECT "Id" FROM buzzup_fixture_accounts)
    OR "CommentId" IN (SELECT "Id" FROM buzzup_fixture_comments);
DELETE FROM "Likes" WHERE "AccountId" IN (SELECT "Id" FROM buzzup_fixture_accounts)
    OR "PostId" IN (SELECT "Id" FROM buzzup_fixture_posts);
DELETE FROM "Saves" WHERE "AccountId" IN (SELECT "Id" FROM buzzup_fixture_accounts)
    OR "PostId" IN (SELECT "Id" FROM buzzup_fixture_posts);
DELETE FROM "Reposts" WHERE "AccountId" IN (SELECT "Id" FROM buzzup_fixture_accounts)
    OR "PostId" IN (SELECT "Id" FROM buzzup_fixture_posts);
DELETE FROM "Follows" WHERE "FollowerId" IN (SELECT "Id" FROM buzzup_fixture_accounts)
    OR "FolloweeId" IN (SELECT "Id" FROM buzzup_fixture_accounts);
DELETE FROM "Outbox" WHERE "SubjectId" IN (SELECT "Id" FROM buzzup_fixture_accounts)
    OR "SubjectId" IN (SELECT "Id" FROM buzzup_fixture_posts)
    OR "SubjectId" IN (SELECT "Id" FROM buzzup_fixture_comments)
    OR CASE WHEN "Type" IN ('PostPublished.v1','PostEdited.v1')
        THEN NULLIF("Payload", '')::jsonb->>'AuthorId' END IN (SELECT "Id"::text FROM buzzup_fixture_accounts)
    OR CASE WHEN "Type" IN ('PostPublished.v1','PostEdited.v1')
        THEN NULLIF("Payload", '')::jsonb->>'Id' END IN (SELECT "Id"::text FROM buzzup_fixture_posts);
DELETE FROM "Replies" WHERE "Id" IN (SELECT "Id" FROM buzzup_fixture_comments);
DELETE FROM "Posts" WHERE "Id" IN (SELECT "Id" FROM buzzup_fixture_posts);
DELETE FROM "AgreementReceipts" WHERE "AccountId" IN (SELECT "Id" FROM buzzup_fixture_accounts);
-- Identity cascades delete only the removed accounts' claims, tokens, logins, passkeys and roles.
DELETE FROM "AspNetUsers" WHERE "Id" IN (SELECT "Id" FROM buzzup_fixture_accounts);

DO $cleanup$
BEGIN
    IF EXISTS (TABLE buzzup_preserved_accounts EXCEPT TABLE "AspNetUsers")
        OR EXISTS (TABLE "AspNetUsers" EXCEPT TABLE buzzup_preserved_accounts)
        OR EXISTS (TABLE buzzup_preserved_profiles EXCEPT TABLE "Profiles")
        OR EXISTS (TABLE "Profiles" EXCEPT TABLE buzzup_preserved_profiles)
        OR EXISTS (TABLE buzzup_preserved_posts EXCEPT TABLE "Posts")
        OR EXISTS (TABLE "Posts" EXCEPT TABLE buzzup_preserved_posts)
        OR EXISTS (TABLE buzzup_preserved_comments EXCEPT TABLE "Replies")
        OR EXISTS (TABLE "Replies" EXCEPT TABLE buzzup_preserved_comments) THEN
        RAISE EXCEPTION 'Preserved rows changed: rollback required.';
    END IF;
END $cleanup$;
ROLLBACK;
