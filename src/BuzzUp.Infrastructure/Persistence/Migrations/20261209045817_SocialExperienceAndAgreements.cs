using System;
using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace BuzzUp.Infrastructure.Persistence.Migrations
{
    /// <inheritdoc />
    public partial class SocialExperienceAndAgreements : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropIndex(
                name: "IX_Replies_AuthorId",
                table: "Replies");

            migrationBuilder.AddColumn<int>(
                name: "Depth",
                table: "Replies",
                type: "integer",
                nullable: false,
                defaultValue: 0);

            migrationBuilder.AddColumn<DateTimeOffset>(
                name: "EditedAt",
                table: "Replies",
                type: "timestamp with time zone",
                nullable: true);

            migrationBuilder.AddColumn<Guid>(
                name: "ParentId",
                table: "Replies",
                type: "uuid",
                nullable: true);

            migrationBuilder.AddColumn<bool>(
                name: "Removed",
                table: "Replies",
                type: "boolean",
                nullable: false,
                defaultValue: false);

            migrationBuilder.AddColumn<Guid>(
                name: "RequestId",
                table: "Replies",
                type: "uuid",
                nullable: false,
                defaultValue: new Guid("00000000-0000-0000-0000-000000000000"));

            migrationBuilder.AddColumn<int>(
                name: "Revision",
                table: "Replies",
                type: "integer",
                nullable: false,
                defaultValue: 0);

            migrationBuilder.AddColumn<Guid>(
                name: "AvatarId",
                table: "Profiles",
                type: "uuid",
                nullable: true);

            migrationBuilder.AddColumn<Guid>(
                name: "CoverId",
                table: "Profiles",
                type: "uuid",
                nullable: true);

            migrationBuilder.AddColumn<bool>(
                name: "AllowDownloads",
                table: "Posts",
                type: "boolean",
                nullable: false,
                defaultValue: false);

            migrationBuilder.AddColumn<bool>(
                name: "IsReel",
                table: "Posts",
                type: "boolean",
                nullable: false,
                defaultValue: false);

            migrationBuilder.CreateTable(
                name: "AgreementReceipts",
                columns: table => new
                {
                    Id = table.Column<Guid>(type: "uuid", nullable: false),
                    AccountId = table.Column<Guid>(type: "uuid", nullable: false),
                    Version = table.Column<string>(type: "text", nullable: false),
                    ContentHash = table.Column<string>(type: "text", nullable: false),
                    Locale = table.Column<string>(type: "text", nullable: false),
                    AcceptedAt = table.Column<DateTimeOffset>(type: "timestamp with time zone", nullable: false),
                    Terms = table.Column<bool>(type: "boolean", nullable: false),
                    PrivacyRead = table.Column<bool>(type: "boolean", nullable: false),
                    DataAuthorization = table.Column<bool>(type: "boolean", nullable: false),
                    Community = table.Column<bool>(type: "boolean", nullable: false),
                    Commercial = table.Column<bool>(type: "boolean", nullable: false),
                    PersonalizedAds = table.Column<bool>(type: "boolean", nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_AgreementReceipts", x => x.Id);
                    table.ForeignKey(
                        name: "FK_AgreementReceipts_Profiles_AccountId",
                        column: x => x.AccountId,
                        principalTable: "Profiles",
                        principalColumn: "Id",
                        onDelete: ReferentialAction.Restrict);
                });

            migrationBuilder.CreateTable(
                name: "CommentLikes",
                columns: table => new
                {
                    CommentId = table.Column<Guid>(type: "uuid", nullable: false),
                    AccountId = table.Column<Guid>(type: "uuid", nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_CommentLikes", x => new { x.CommentId, x.AccountId });
                    table.ForeignKey(
                        name: "FK_CommentLikes_Profiles_AccountId",
                        column: x => x.AccountId,
                        principalTable: "Profiles",
                        principalColumn: "Id",
                        onDelete: ReferentialAction.Restrict);
                    table.ForeignKey(
                        name: "FK_CommentLikes_Replies_CommentId",
                        column: x => x.CommentId,
                        principalTable: "Replies",
                        principalColumn: "Id",
                        onDelete: ReferentialAction.Cascade);
                });

            migrationBuilder.CreateTable(
                name: "MediaAssets",
                columns: table => new
                {
                    Id = table.Column<Guid>(type: "uuid", nullable: false),
                    OwnerId = table.Column<Guid>(type: "uuid", nullable: false),
                    Kind = table.Column<int>(type: "integer", nullable: false),
                    Purpose = table.Column<int>(type: "integer", nullable: false),
                    StorageKey = table.Column<string>(type: "text", nullable: false),
                    PosterKey = table.Column<string>(type: "text", nullable: true),
                    MimeType = table.Column<string>(type: "text", nullable: false),
                    Width = table.Column<int>(type: "integer", nullable: false),
                    Height = table.Column<int>(type: "integer", nullable: false),
                    Duration = table.Column<double>(type: "double precision", nullable: false),
                    Alt = table.Column<string>(type: "character varying(500)", maxLength: 500, nullable: false),
                    CreatedAt = table.Column<DateTimeOffset>(type: "timestamp with time zone", nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_MediaAssets", x => x.Id);
                    table.ForeignKey(
                        name: "FK_MediaAssets_Profiles_OwnerId",
                        column: x => x.OwnerId,
                        principalTable: "Profiles",
                        principalColumn: "Id",
                        onDelete: ReferentialAction.Restrict);
                });

            migrationBuilder.CreateTable(
                name: "Reposts",
                columns: table => new
                {
                    AccountId = table.Column<Guid>(type: "uuid", nullable: false),
                    PostId = table.Column<Guid>(type: "uuid", nullable: false),
                    CreatedAt = table.Column<DateTimeOffset>(type: "timestamp with time zone", nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_Reposts", x => new { x.AccountId, x.PostId });
                    table.ForeignKey(
                        name: "FK_Reposts_Posts_PostId",
                        column: x => x.PostId,
                        principalTable: "Posts",
                        principalColumn: "Id",
                        onDelete: ReferentialAction.Cascade);
                    table.ForeignKey(
                        name: "FK_Reposts_Profiles_AccountId",
                        column: x => x.AccountId,
                        principalTable: "Profiles",
                        principalColumn: "Id",
                        onDelete: ReferentialAction.Restrict);
                });

            migrationBuilder.CreateTable(
                name: "PostAttachments",
                columns: table => new
                {
                    PostId = table.Column<Guid>(type: "uuid", nullable: false),
                    MediaId = table.Column<Guid>(type: "uuid", nullable: false),
                    Position = table.Column<int>(type: "integer", nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_PostAttachments", x => new { x.PostId, x.MediaId });
                    table.ForeignKey(
                        name: "FK_PostAttachments_MediaAssets_MediaId",
                        column: x => x.MediaId,
                        principalTable: "MediaAssets",
                        principalColumn: "Id",
                        onDelete: ReferentialAction.Restrict);
                    table.ForeignKey(
                        name: "FK_PostAttachments_Posts_PostId",
                        column: x => x.PostId,
                        principalTable: "Posts",
                        principalColumn: "Id",
                        onDelete: ReferentialAction.Cascade);
                });

            // Existing comments predate request IDs; use their unique IDs before adding the retry constraint.
            migrationBuilder.Sql("""UPDATE "Replies" SET "RequestId" = "Id", "Revision" = 1 WHERE "RequestId" = '00000000-0000-0000-0000-000000000000'""");

            migrationBuilder.CreateIndex(
                name: "IX_Replies_AuthorId_RequestId",
                table: "Replies",
                columns: new[] { "AuthorId", "RequestId" },
                unique: true);

            migrationBuilder.CreateIndex(
                name: "IX_AgreementReceipts_AccountId_Version_ContentHash",
                table: "AgreementReceipts",
                columns: new[] { "AccountId", "Version", "ContentHash" },
                unique: true);

            migrationBuilder.CreateIndex(
                name: "IX_CommentLikes_AccountId",
                table: "CommentLikes",
                column: "AccountId");

            migrationBuilder.CreateIndex(
                name: "IX_MediaAssets_OwnerId",
                table: "MediaAssets",
                column: "OwnerId");

            migrationBuilder.CreateIndex(
                name: "IX_PostAttachments_MediaId",
                table: "PostAttachments",
                column: "MediaId",
                unique: true);

            migrationBuilder.CreateIndex(
                name: "IX_Reposts_PostId",
                table: "Reposts",
                column: "PostId");
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropTable(
                name: "AgreementReceipts");

            migrationBuilder.DropTable(
                name: "CommentLikes");

            migrationBuilder.DropTable(
                name: "PostAttachments");

            migrationBuilder.DropTable(
                name: "Reposts");

            migrationBuilder.DropTable(
                name: "MediaAssets");

            migrationBuilder.DropIndex(
                name: "IX_Replies_AuthorId_RequestId",
                table: "Replies");

            migrationBuilder.DropColumn(
                name: "Depth",
                table: "Replies");

            migrationBuilder.DropColumn(
                name: "EditedAt",
                table: "Replies");

            migrationBuilder.DropColumn(
                name: "ParentId",
                table: "Replies");

            migrationBuilder.DropColumn(
                name: "Removed",
                table: "Replies");

            migrationBuilder.DropColumn(
                name: "RequestId",
                table: "Replies");

            migrationBuilder.DropColumn(
                name: "Revision",
                table: "Replies");

            migrationBuilder.DropColumn(
                name: "AvatarId",
                table: "Profiles");

            migrationBuilder.DropColumn(
                name: "CoverId",
                table: "Profiles");

            migrationBuilder.DropColumn(
                name: "AllowDownloads",
                table: "Posts");

            migrationBuilder.DropColumn(
                name: "IsReel",
                table: "Posts");

            migrationBuilder.CreateIndex(
                name: "IX_Replies_AuthorId",
                table: "Replies",
                column: "AuthorId");
        }
    }
}
