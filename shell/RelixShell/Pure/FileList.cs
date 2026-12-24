using System;
using System.Collections.Generic;
using System.IO;

namespace RelixShell
{
    /// <summary>
    /// The files found walking a folder, with a cap so a huge one can't use up the
    /// memory. Only the wanted extensions count: a PS1 game with its music has one
    /// .cue and a dozen .bin tracks, and the tracks aren't games. If the cap is
    /// reached, Truncated says so: a limit nobody hears about looks like missing games.
    /// </summary>
    internal sealed class FileList
    {
        /// <summary>The most files listed.</summary>
        public const int MaxFiles = 5000;

        /// <summary>The most files looked at, wanted or not.</summary>
        public const int MaxVisited = 100000;

        private readonly HashSet<string> extensions;
        private int visited;

        /// <param name="extensions">With or without the dot ("chd", ".png"); null or empty takes every file.</param>
        public FileList(IEnumerable<string> extensions = null)
        {
            this.extensions = new HashSet<string>(StringComparer.OrdinalIgnoreCase);
            foreach (string extension in extensions ?? new string[0])
            {
                this.extensions.Add("." + extension.TrimStart('.'));
            }
        }

        public List<string> Files { get; } = new List<string>();

        /// <summary>There were more files than it takes.</summary>
        public bool Truncated { get; private set; }

        /// <summary>Adds a file if it's wanted. False when there's no room: the walk can stop.</summary>
        public bool Add(string path)
        {
            if (Truncated)
            {
                return false;
            }
            bool wanted = extensions.Count == 0 || extensions.Contains(Path.GetExtension(path));
            if (++visited > MaxVisited || (wanted && Files.Count >= MaxFiles))
            {
                Truncated = true;
                return false;
            }
            if (wanted)
            {
                Files.Add(path);
            }
            return true;
        }
    }
}
