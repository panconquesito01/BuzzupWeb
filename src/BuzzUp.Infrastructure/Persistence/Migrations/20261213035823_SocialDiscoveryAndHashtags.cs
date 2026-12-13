using System;
using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace BuzzUp.Infrastructure.Persistence.Migrations
{
    /// <inheritdoc />
    public partial class SocialDiscoveryAndHashtags : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.AddColumn<string>(
                name: "GifId",
                table: "Posts",
                type: "character varying(100)",
                maxLength: 100,
                nullable: true);

            migrationBuilder.CreateTable(
                name: "PostTags",
                columns: table => new
                {
                    PostId = table.Column<Guid>(type: "uuid", nullable: false),
                    Tag = table.Column<string>(type: "character varying(50)", maxLength: 50, nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_PostTags", x => new { x.PostId, x.Tag });
                    table.ForeignKey(
                        name: "FK_PostTags_Posts_PostId",
                        column: x => x.PostId,
                        principalTable: "Posts",
                        principalColumn: "Id",
                        onDelete: ReferentialAction.Cascade);
                });

            migrationBuilder.CreateIndex(
                name: "IX_PostTags_Tag",
                table: "PostTags",
                column: "Tag");
            migrationBuilder.Sql("""
                INSERT INTO "PostTags" ("PostId", "Tag")
                SELECT p."Id", t.tag FROM "Posts" p
                CROSS JOIN LATERAL (
                    SELECT DISTINCT lower(m[1] COLLATE "pg_c_utf8") AS tag
                    FROM regexp_matches(normalize(p."Body", NFKC) COLLATE "pg_c_utf8", '(?<![[:alnum:]_])#([[:alnum:]_]{1,50})(?![[:alnum:]_])', 'g') AS m
                    ORDER BY tag LIMIT 20
                ) t ON CONFLICT DO NOTHING;
                """);
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropTable(
                name: "PostTags");

            migrationBuilder.DropColumn(
                name: "GifId",
                table: "Posts");
        }
    }
}
