namespace BuzzUp.Application;
/// <summary>Bounds simultaneous uploads before their bytes are read.</summary>
public interface IUploadGate
{
    IDisposable Enter(Guid account);
}
