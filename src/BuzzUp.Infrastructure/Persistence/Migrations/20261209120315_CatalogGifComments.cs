using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace BuzzUp.Infrastructure.Persistence.Migrations
{
    /// <inheritdoc />
    public partial class CatalogGifComments : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.AddColumn<string>(
                name: "GifId",
                table: "Replies",
                type: "character varying(100)",
                maxLength: 100,
                nullable: true);
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropColumn(
                name: "GifId",
                table: "Replies");
        }
    }
}
