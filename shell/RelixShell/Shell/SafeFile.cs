using System;
using System.Threading.Tasks;
using Windows.Storage;

namespace RelixShell
{
    /// <summary>
    /// Writes a file on the USB drive without ever leaving it half-written: the content
    /// goes to a temporary file next to it, which takes the real name only once it's
    /// complete. If the power goes out, the drive is unplugged or the Xbox closes Relix
    /// halfway, the file stays as it was.
    /// </summary>
    internal static class SafeFile
    {
        private const string TempExtension = ".tmp";

        public static Task<StorageFile> WriteTextAsync(StorageFolder folder, string name, string text)
        {
            return WriteAsync(folder, name, async temp => await FileIO.WriteTextAsync(temp, text));
        }

        public static Task<StorageFile> WriteBytesAsync(StorageFolder folder, string name, byte[] bytes)
        {
            return WriteAsync(folder, name, async temp => await FileIO.WriteBytesAsync(temp, bytes));
        }

        /// <summary>write fills the temporary file; if it throws, nothing changes and the error goes on.</summary>
        public static async Task<StorageFile> WriteAsync(StorageFolder folder, string name, Func<StorageFile, Task> write)
        {
            StorageFile temp = await folder.CreateFileAsync(name + TempExtension, CreationCollisionOption.ReplaceExisting);
            try
            {
                await write(temp);
                await temp.RenameAsync(name, NameCollisionOption.ReplaceExisting);
            }
            catch (Exception)
            {
                await TryDeleteAsync(temp);
                throw;
            }
            return await folder.GetFileAsync(name);
        }

        private static async Task TryDeleteAsync(StorageFile temp)
        {
            try
            {
                await temp.DeleteAsync();
            }
            catch (Exception)
            {
                // The next write replaces it
            }
        }
    }
}
