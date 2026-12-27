using System;
using System.Collections.Generic;
using System.Net;
using System.Text.RegularExpressions;

namespace RelixShell
{
    /// <summary>A path (or name) and the one it changes to, with "/".</summary>
    internal sealed class Rename
    {
        public string From;
        public string To;

        /// <summary>A whole folder: what's inside moves along.</summary>
        public bool Folder;
    }

    /// <summary>
    /// The part of renaming a game (see RomRenamer) that only works with text: which
    /// paths are accepted, which files are saves and how gamelist.xml changes.
    /// It doesn't touch the drive, so shell/RelixShell.Tests can test it on any PC.
    /// </summary>
    internal static class RenameRules
    {
        /// <summary>Saves RetroArch can keep next to the game ("Write saves to content directory").</summary>
        private static readonly Regex SaveSuffix = new Regex(
            @"^\.(srm|sav|rtc|eep|sra|fla|mpk|mcd|mcr|ldci|state(\d+|\.auto)?)(\.png)?$", RegexOptions.IgnoreCase);

        private static readonly Regex PathElement = new Regex("<path>([^<]*)</path>");

        /// <summary>".srm", ".state1", ".state.auto.png"... (a .bin next to the game is a track, not a save)</summary>
        public static bool IsSaveSuffix(string suffix)
        {
            return SaveSuffix.IsMatch(suffix);
        }

        /// <summary>A path that tries to leave its folder ("..") or names a drive is never used.</summary>
        public static bool IsUnsafe(string path)
        {
            foreach (string part in path.Split('/'))
            {
                if (part == ".." || part == "." || part.Length == 0 || part.Contains(":"))
                {
                    return true;
                }
            }
            return false;
        }

        /// <summary>
        /// The gamelist with its &lt;path&gt; entries renamed, changed in the text itself: the
        /// rest of the file stays exactly as it was. count: how many entries changed.
        /// </summary>
        public static string RenameInGamelist(string text, IList<Rename> renames, out int count)
        {
            int changed = 0;
            string updated = PathElement.Replace(text, match =>
            {
                string raw = WebUtility.HtmlDecode(match.Groups[1].Value);
                string relative = raw.Replace('\\', '/');
                bool dotted = relative.StartsWith("./", StringComparison.Ordinal);
                if (dotted) relative = relative.Substring(2);

                foreach (Rename r in renames)
                {
                    bool same = SameName(relative, r.From);
                    bool inside = r.Folder && relative.StartsWith(r.From + "/", StringComparison.OrdinalIgnoreCase);
                    if (same || inside)
                    {
                        changed++;
                        string renamed = r.To + relative.Substring(r.From.Length);
                        return "<path>" + (dotted ? "./" : "") + EscapeXml(renamed) + "</path>";
                    }
                }
                return match.Value;
            });
            count = changed;
            return updated;
        }

        private static string EscapeXml(string text)
        {
            return text.Replace("&", "&amp;").Replace("<", "&lt;").Replace(">", "&gt;");
        }

        /// <summary>Windows sees "okami" and "Okami" as the same name.</summary>
        public static bool SameName(string a, string b)
        {
            return string.Equals(a, b, StringComparison.OrdinalIgnoreCase);
        }

        public static string ToWindows(string path)
        {
            return path.Replace('/', '\\');
        }

        public static string LastPart(string path)
        {
            int slash = path.LastIndexOf('/');
            return slash >= 0 ? path.Substring(slash + 1) : path;
        }

        public static string ParentOf(string path)
        {
            int slash = path.LastIndexOf('/');
            return slash >= 0 ? path.Substring(0, slash) : "";
        }
    }
}
