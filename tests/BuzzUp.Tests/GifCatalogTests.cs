using System.Net;
using System.Text;
using BuzzUp.Infrastructure.Gifs;
using BuzzUp.Domain.Common;
using Microsoft.Extensions.Configuration;

namespace BuzzUp.Tests;
public sealed class GifCatalogTests
{
    private sealed class Handler(string rating="pg",HttpStatusCode status=HttpStatusCode.OK):HttpMessageHandler
    {
        public int Calls;
        protected override Task<HttpResponseMessage> SendAsync(HttpRequestMessage request,CancellationToken ct)
        {
            Calls++;Assert.Equal("api.giphy.com",request.RequestUri!.Host);Assert.Contains("rating=pg",request.RequestUri.Query);
            return Task.FromResult(new HttpResponseMessage(status){Content=new StringContent("{\"data\":{\"id\":\"FixtureGif1\",\"type\":\"gif\",\"rating\":\""+rating+"\"}}",Encoding.UTF8,"application/json")});
        }
    }
    private static GiphyCatalog Catalog(Handler handler,bool configured=true)=>new(new HttpClient(handler),new ConfigurationBuilder().AddInMemoryCollection(new Dictionary<string,string?>{{"Gifs:Giphy:WebApiKey",configured?"synthetic-web-api-key":null}}).Build());
    [Fact]public async Task Publication_validates_fresh_provider_metadata(){var handler=new Handler();await Catalog(handler).ValidateAsync("FixtureGif1",default);Assert.Equal(1,handler.Calls);}
    [Theory][InlineData("r")][InlineData("pg-13")][InlineData("")]
    public async Task Content_above_general_rating_is_rejected(string rating){var error=await Assert.ThrowsAsync<RuleViolation>(()=>Catalog(new(rating)).ValidateAsync("FixtureGif1",default));Assert.Equal("gif_unavailable",error.Code);}
    [Theory][InlineData("https://other.invalid/gif")][InlineData("../invalid")][InlineData("")]
    public async Task Arbitrary_urls_and_invalid_ids_never_make_network_requests(string id){var handler=new Handler();var error=await Assert.ThrowsAsync<RuleViolation>(()=>Catalog(handler).ValidateAsync(id,default));Assert.Equal("gif_invalid",error.Code);Assert.Equal(0,handler.Calls);}
    [Fact]public async Task Missing_configuration_is_explicit(){var handler=new Handler();var catalog=Catalog(handler,false);Assert.False(catalog.Configuration.Enabled);Assert.Null(catalog.Configuration.WebApiKey);Assert.Equal("gif_not_configured",(await Assert.ThrowsAsync<RuleViolation>(()=>catalog.ValidateAsync("FixtureGif1",default))).Code);Assert.Equal(0,handler.Calls);}
    [Theory][InlineData(HttpStatusCode.TooManyRequests,"gif_rate_limited")][InlineData(HttpStatusCode.ServiceUnavailable,"gif_service_unavailable")]
    public async Task Provider_failure_has_a_specific_error(HttpStatusCode status,string code){var error=await Assert.ThrowsAsync<RuleViolation>(()=>Catalog(new(status:status)).ValidateAsync("FixtureGif1",default));Assert.Equal(code,error.Code);}
}
