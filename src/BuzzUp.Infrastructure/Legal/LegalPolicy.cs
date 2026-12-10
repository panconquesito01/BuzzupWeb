using System.Security.Cryptography;
using System.Text;
using System.Text.Json;
using BuzzUp.Application;
using BuzzUp.Domain.Common;
namespace BuzzUp.Infrastructure.Legal;
public sealed class LegalPolicy:ILegalPolicy
{
 public string Version{get;} public string ContentHash{get;} public string CatalogJson{get;}
 public LegalPolicy(){using var stream=typeof(LegalPolicy).Assembly.GetManifestResourceStream("BuzzUp.Legal.Catalog.json")??throw new InvalidOperationException("Legal catalog missing.");using var reader=new StreamReader(stream,Encoding.UTF8);CatalogJson=reader.ReadToEnd();using var json=JsonDocument.Parse(CatalogJson);Version=json.RootElement.GetProperty("version").GetString()!;ContentHash=Convert.ToHexStringLower(SHA256.HashData(Encoding.UTF8.GetBytes(CatalogJson)));}
 public void Validate(RegistrationAgreements? a){if(a is null||!a.Terms||!a.PrivacyRead||!a.DataAuthorization||!a.Community)throw new RuleViolation("agreements_required");if(a.Version!=Version)throw new RuleViolation("agreements_outdated");if(a.Commercial||a.PersonalizedAds)throw new RuleViolation("optional_consent_unavailable");}
}
