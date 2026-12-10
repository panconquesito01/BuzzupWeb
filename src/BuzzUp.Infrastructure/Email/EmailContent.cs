using BuzzUp.Application;

namespace BuzzUp.Infrastructure.Email;

internal sealed record EmailContent(string Subject, string Preheader, string Title, string Intro, string Action, string Expiry, string Notice, string Fallback, string Footer)
{
    public static EmailContent For(VerificationEmail message)
    {
        var en = message.Locale == "en";
        if (message.Action == AccountEmailAction.ResetPassword) return en
            ? new("Reset your BuzzUp password", "A secure link to get back to your conversations.", "Let's get you back in.", "You requested a new password for your BuzzUp account. Choose one using the button below.", "Choose a new password", "Valid for 1 hour · one use only", "Didn't request this? Ignore this email. Your current password will stay the same.", "Button not working? Copy this link into your browser:", "For your security, BuzzUp will never ask you to reply with your password.")
            : new("Recupera el acceso a BuzzUp", "Un enlace seguro para volver a tus conversaciones.", "Volvamos a conectar.", "Solicitaste una nueva contraseña para tu cuenta de BuzzUp. Elige una con el botón de abajo.", "Elegir nueva contraseña", "Válido por 1 hora · un solo uso", "¿No lo solicitaste? Ignora este correo. Tu contraseña actual seguirá siendo la misma.", "¿El botón no funciona? Copia este enlace en tu navegador:", "Por tu seguridad, BuzzUp nunca te pedirá responder con tu contraseña.");
        return en
            ? new("Confirm your BuzzUp account", "One last step. Your next conversation is waiting.", "Your people are out there.", "Welcome to BuzzUp. Confirm that this email belongs to you and start sharing ideas, discovering people and joining the conversation.", "Confirm my account", "Valid for 24 hours", "Didn't create this account? You can safely ignore this email.", "Button not working? Copy this link into your browser:", "Your real name stays private until you decide to share it.")
            : new("Confirma tu cuenta de BuzzUp", "Solo falta un paso. Tu próxima conversación te espera.", "Tu gente está ahí fuera.", "Te damos la bienvenida a BuzzUp. Confirma que este correo es tuyo y empieza a compartir ideas, descubrir personas y sumarte a la conversación.", "Confirmar mi cuenta", "Válido por 24 horas", "¿No creaste esta cuenta? Puedes ignorar este correo con tranquilidad.", "¿El botón no funciona? Copia este enlace en tu navegador:", "Tu nombre real sigue siendo privado hasta que tú decidas compartirlo.");
    }
}
