using System.Text.Encodings.Web;
using BuzzUp.Application;
using MimeKit;

namespace BuzzUp.Infrastructure.Email;

internal static class VerificationEmailTemplate
{
    public static MimeMessage Create(VerificationEmail message, SmtpOptions smtp)
    {
        var content = EmailContent.For(message);
        var url = HtmlEncoder.Default.Encode(message.VerificationUrl);
        var en = message.Locale == "en";
        var body = new BodyBuilder {
            TextBody = $"BuzzUp\n\n{content.Title}\n\n{content.Intro}\n\n{content.Action}: {message.VerificationUrl}\n\n{content.Expiry}\n\n{content.Notice}\n\n{content.Footer}",
            HtmlBody = $$$"""
            <!doctype html><html lang="{{{(en ? "en" : "es")}}}"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>{{{content.Subject}}}</title>
            <style>@media screen and (max-width:600px){.email-pad{padding:28px 24px!important}.email-title{font-size:30px!important}.email-wrap{padding:20px 12px!important}}</style></head>
            <body style="margin:0;padding:0;background:#f4f6fb;color:#18243d;font-family:Arial,Helvetica,sans-serif">
            <div style="display:none;font-size:1px;line-height:1px;max-height:0;overflow:hidden;opacity:0">{{{content.Preheader}}}</div>
            <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="background:#f4f6fb"><tr><td class="email-wrap" align="center" style="padding:48px 20px">
            <table role="presentation" width="560" cellspacing="0" cellpadding="0" style="width:100%;max-width:560px"><tr><td style="padding:0 0 24px">
            <table role="presentation" cellspacing="0" cellpadding="0"><tr><td width="44"><img src="cid:buzzup-symbol" alt="" width="40" height="40" style="display:block;border:0"></td><td style="padding-left:10px;font-size:26px;font-weight:bold;letter-spacing:-1px;color:#18243d">Buzz<span style="color:#3455f5">Up</span></td></tr></table>
            </td></tr><tr><td style="background:#fff;border:1px solid #e0e6f0;border-radius:20px;overflow:hidden">
            <table role="presentation" width="100%" cellspacing="0" cellpadding="0"><tr><td style="height:6px;background:#3455f5;border-radius:20px 20px 0 0"></td></tr>
            <tr><td class="email-pad" style="padding:40px 40px 24px">
            <p style="margin:0 0 16px;font-size:14px;color:#52627e">{{{(en ? "Your account. Your space." : "Tu cuenta. Tu espacio.")}}}</p>
            <h1 class="email-title" style="margin:0 0 20px;font-size:36px;line-height:1.15;letter-spacing:-1.2px;color:#18243d">{{{content.Title}}}</h1>
            <p style="margin:0 0 28px;font-size:16px;line-height:1.7;color:#52627e">{{{content.Intro}}}</p>
            <table role="presentation" cellspacing="0" cellpadding="0"><tr><td align="center" bgcolor="#3455f5" style="border-radius:10px"><a href="{{{url}}}" style="display:inline-block;padding:15px 24px;font-size:16px;font-weight:bold;line-height:24px;color:#fff;text-decoration:none;border:1px solid #3455f5;border-radius:10px">{{{content.Action}}}&nbsp; &#8599;</a></td></tr></table>
            <p style="margin:16px 0 0;font-size:13px;color:#52627e">{{{content.Expiry}}}</p>
            </td></tr><tr><td class="email-pad" style="padding:4px 40px 32px">
            <table role="presentation" width="100%" cellspacing="0" cellpadding="0"><tr><td style="padding:18px 20px;background:#f4f6fb;border-radius:10px;border-left:3px solid #ffe082;font-size:14px;line-height:1.65;color:#52627e">{{{content.Notice}}}</td></tr></table>
            <p style="margin:28px 0 8px;font-size:12px;line-height:1.6;color:#52627e">{{{content.Fallback}}}</p>
            <p style="margin:0;font-size:12px;line-height:1.6;word-break:break-all;overflow-wrap:anywhere"><a href="{{{url}}}" style="color:#2948d4;text-decoration:underline">{{{url}}}</a></p>
            </td></tr></table></td></tr><tr><td align="center" style="padding:24px 20px;font-size:12px;line-height:1.7;color:#52627e">{{{content.Footer}}}<br>BuzzUp · {{{(en ? "What moves you brings us together." : "Lo que te mueve, nos conecta.")}}}</td></tr></table>
            </td></tr></table></body></html>
            """
        };
        using var logo = typeof(VerificationEmailTemplate).Assembly.GetManifestResourceStream("BuzzUp.Email.Logo.png")
            ?? throw new InvalidOperationException("The BuzzUp email logo resource is missing.");
        using var bytes = new MemoryStream(); logo.CopyTo(bytes);
        var resource = body.LinkedResources.Add("buzzup-symbol.png", bytes.ToArray(), new ContentType("image", "png"));
        resource.ContentId = "buzzup-symbol";
        var mail = new MimeMessage();
        mail.From.Add(new MailboxAddress(smtp.FromName, smtp.FromAddress));
        mail.To.Add(MailboxAddress.Parse(message.To));
        mail.Subject = content.Subject; mail.Body = body.ToMessageBody();
        return mail;
    }
}
