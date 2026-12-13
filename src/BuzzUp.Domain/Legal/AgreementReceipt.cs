using BuzzUp.Domain.Common;
namespace BuzzUp.Domain.Legal;
public sealed class AgreementReceipt
{
 public Guid Id { get; private set; }
 public Guid AccountId { get; private set; }
 public string Version { get; private set; }="";
 public string ContentHash { get; private set; }="";
 public string Locale { get; private set; }="es";
 public DateTimeOffset AcceptedAt { get; private set; }
 public bool Terms { get; private set; }
 public bool PrivacyRead { get; private set; }
 public bool DataAuthorization { get; private set; }
 public bool Community { get; private set; }
 public bool Commercial { get; private set; }
 public bool PersonalizedAds { get; private set; }
 private AgreementReceipt(){}
 public static AgreementReceipt Create(Guid actor,string version,string hash,string locale,DateTimeOffset now,bool terms,bool privacy,bool data,bool community)
 {
  if(!terms||!privacy||!data||!community||actor==Guid.Empty)throw new RuleViolation("agreements_required");
  return new(){Id=Guid.CreateVersion7(),AccountId=actor,Version=version,ContentHash=hash,Locale=SupportedLocales.Normalize(locale),AcceptedAt=now,Terms=true,PrivacyRead=true,DataAuthorization=true,Community=true};
 }
}
