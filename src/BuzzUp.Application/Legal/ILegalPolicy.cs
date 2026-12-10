namespace BuzzUp.Application;
public sealed record RegistrationAgreements(string Version,bool Terms,bool PrivacyRead,bool DataAuthorization,bool Community,bool Commercial=false,bool PersonalizedAds=false);
public sealed record AgreementView(string Version,string ContentHash,string Locale,DateTimeOffset AcceptedAt,bool Terms,bool PrivacyRead,bool DataAuthorization,bool Community,bool Commercial,bool PersonalizedAds);
public interface ILegalPolicy
{
 string Version{get;} string ContentHash{get;} string CatalogJson{get;}
 void Validate(RegistrationAgreements? agreements);
}
public interface IAgreementStore
{
 Task<bool> HasCurrentAsync(Guid actor,CancellationToken ct);
 Task AcceptAsync(Guid actor,RegistrationAgreements request,string locale,CancellationToken ct);
 Task<IReadOnlyList<AgreementView>> HistoryAsync(Guid actor,CancellationToken ct);
}
