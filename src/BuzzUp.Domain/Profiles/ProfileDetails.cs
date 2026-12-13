using System.Text.RegularExpressions;
using BuzzUp.Domain.Common;
namespace BuzzUp.Domain.Profiles;
public sealed record ProfileDetails(string Gender="",string Pronouns="",string Country="",string City="",string Website="",string SecondaryPhone="",string Locale="es",string[]? Interests=null,bool ShowGender=false,bool ShowPronouns=false,bool ShowLocation=false,bool ShowWebsite=false,bool ShowInterests=false,bool CommercialConsent=false)
{
 public ProfileDetails Validated(){
  string Clean(string? v,int max){var s=(v??"").Trim();if(s.Length>max)throw new RuleViolation("profile_details_invalid");return s;}
  var gender=Clean(Gender,60);var pronouns=Clean(Pronouns,40);var country=Clean(Country,80);var city=Clean(City,80);var site=Clean(Website,300);var phone=Clean(SecondaryPhone,16);
  if(site!=""&&(!Uri.TryCreate(site,UriKind.Absolute,out var u)||u.Scheme is not("https" or "http")||u.UserInfo!=""))throw new RuleViolation("website_invalid");
  if(phone!=""&&!Regex.IsMatch(phone,@"^\+[1-9][0-9]{7,14}$"))throw new RuleViolation("phone_invalid");
  if(Locale is not("es" or "en" or "pt" or "fr" or "de" or "ru" or "zh" or "ja"))throw new RuleViolation("profile_details_invalid");
  var interests=(Interests??[]).Select(v=>Clean(v,30)).Where(v=>v!="").Distinct(StringComparer.OrdinalIgnoreCase).ToArray();if(interests.Length>10)throw new RuleViolation("profile_details_invalid");
  return this with{Gender=gender,Pronouns=pronouns,Country=country,City=city,Website=site,SecondaryPhone=phone,Interests=interests};
 }
}
