using BuzzUp.Application;
using BuzzUp.Domain.Legal;
using BuzzUp.Infrastructure.Persistence;
using Microsoft.EntityFrameworkCore;
namespace BuzzUp.Infrastructure.Legal;
public sealed class AgreementStore(BuzzUpDbContext db,ILegalPolicy policy,IClock clock):IAgreementStore
{
 public Task<bool> HasCurrentAsync(Guid actor,CancellationToken ct)=>db.AgreementReceipts.AnyAsync(a=>a.AccountId==actor&&a.Version==policy.Version&&a.ContentHash==policy.ContentHash,ct);
 public async Task AcceptAsync(Guid actor,RegistrationAgreements request,string locale,CancellationToken ct)
 {
  policy.Validate(request);await using var transaction=await db.Database.BeginTransactionAsync(ct);
  await db.Users.FromSqlInterpolated($"""SELECT * FROM "AspNetUsers" WHERE "Id" = {actor} FOR UPDATE""").ToListAsync(ct);
  if(!await HasCurrentAsync(actor,ct)){db.AgreementReceipts.Add(AgreementReceipt.Create(actor,policy.Version,policy.ContentHash,locale,clock.UtcNow,request.Terms,request.PrivacyRead,request.DataAuthorization,request.Community));await db.SaveChangesAsync(ct);}
  await transaction.CommitAsync(ct);
 }
 public async Task<IReadOnlyList<AgreementView>> HistoryAsync(Guid actor,CancellationToken ct)=>await db.AgreementReceipts.AsNoTracking().Where(a=>a.AccountId==actor).OrderByDescending(a=>a.AcceptedAt).Take(50).Select(a=>new AgreementView(a.Version,a.ContentHash,a.Locale,a.AcceptedAt,a.Terms,a.PrivacyRead,a.DataAuthorization,a.Community,a.Commercial,a.PersonalizedAds)).ToListAsync(ct);
}
