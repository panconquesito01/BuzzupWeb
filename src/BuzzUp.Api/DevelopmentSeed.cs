using BuzzUp.Domain.Profiles;
using BuzzUp.Domain.Publishing;
using BuzzUp.Infrastructure.Persistence;
using Microsoft.AspNetCore.Identity;
using Microsoft.EntityFrameworkCore;

namespace BuzzUp.Api;

internal static class DevelopmentSeed
{
    public static async Task RunAsync(IServiceProvider services)
    {
        var db = services.GetRequiredService<BuzzUpDbContext>();
        if (await db.Profiles.AnyAsync()) return;
        var users = services.GetRequiredService<UserManager<Account>>(); var now = DateTimeOffset.UtcNow;
        var samples = new[] {
            ("aliciatorres", "Alicia", "Torres", "Diseño productos digitales. Siempre aprendiendo algo nuevo.", "design", "Una pequeña idea para hoy: el mejor diseño no es el que añade más, sino el que te deja concentrarte en lo que importa.\n\n¿Qué producto os ha hecho pensar «esto está muy bien resuelto» últimamente?", "studio"),
            ("mateo.dev", "Mateo", "Ríos", "Código, café y conversaciones que merecen la pena.", "technology", "Hoy por fin he terminado ese proyecto que llevaba meses en una carpeta llamada ‘algún día’.\n\nNo es perfecto, pero ya existe. A veces ese es el paso más importante. 🚀", ""),
            ("valentina", "Valentina", "Cruz", "Encuentro historias en las cosas de todos los días.", "life", "Salí a caminar sin auriculares y acabé descubriendo un lugar al que nunca había prestado atención. A cinco minutos de casa.\n\nRecordatorio para mí: mirar un poco más y correr un poco menos.", "landscape"),
            ("sam.writes", "Sam", "Rivera", "Lecturas, cultura y preguntas abiertas.", "culture", "¿Qué libro recomendarías a alguien que quiere volver a leer, pero no sabe por dónde empezar?\n\nYo empiezo: uno corto, que te dé curiosidad y que no sientas como una obligación. 📚", "") };
        var i = 0;
        foreach (var s in samples)
        {
            var user = new Account { Id = Guid.CreateVersion7(), Email = s.Item1 + "@example.invalid", UserName = s.Item1, EmailConfirmed = true, AcceptedTerms = true };
            if (!(await users.CreateAsync(user)).Succeeded) throw new InvalidOperationException("Sample account could not be created.");
            var p = MemberProfile.Create(user.Id, s.Item1, s.Item2, s.Item3, new DateOnly(1994, 6, 15), now);
            p.Update(s.Item4, true); db.Profiles.Add(p);
            var post = Post.Create(user.Id, Guid.NewGuid(), s.Item6, s.Item5, PostAudience.Public, ContentCategory.General, now.AddMinutes(-12 - i * 31));
            post.MarkAsSample(s.Item7.Length == 0 ? null : s.Item7); db.Posts.Add(post); i++;
        }
        await db.SaveChangesAsync();
    }
}
