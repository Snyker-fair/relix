using System.Collections.Generic;
using Xunit;

namespace RelixShell.Tests
{
    public class RenameRulesTests
    {
        [Theory]
        [InlineData("../Game.chd")]
        [InlineData("Sub/../../Game.chd")]
        [InlineData("C:/Game.chd")]
        [InlineData("Sub//Game.chd")]
        [InlineData("./Game.chd")]
        public void Paths_that_leave_their_folder_are_refused(string path)
        {
            Assert.True(RenameRules.IsUnsafe(path));
        }

        [Theory]
        [InlineData("Game.chd")]
        [InlineData("Sub/Game... (USA).chd")]
        [InlineData("Final Fantasy VII (USA)/Final Fantasy VII (USA) (Disc 1).cue")]
        public void Normal_paths_are_accepted(string path)
        {
            Assert.False(RenameRules.IsUnsafe(path));
        }

        [Theory]
        [InlineData(".srm", true)]
        [InlineData(".state", true)]
        [InlineData(".state12", true)]
        [InlineData(".state.auto.png", true)]
        [InlineData(".SRM", true)]
        [InlineData(".bin", false)]
        [InlineData(".chd", false)]
        [InlineData(".srm.old", false)]
        public void Only_saves_move_from_the_games_folder(string suffix, bool save)
        {
            Assert.Equal(save, RenameRules.IsSaveSuffix(suffix));
        }

        private const string Gamelist =
            "<?xml version=\"1.0\"?>\n<alternativeEmulator>\n\t<label>X</label>\n</alternativeEmulator>\n<gameList>\n"
            + "\t<game>\n\t\t<path>./Tom &amp; Jerry.chd</path>\n\t\t<name>Tom &amp; Jerry</name>\n\t</game>\n"
            + "\t<game>\n\t\t<path>./Halo 3/default.xex</path>\n\t</game>\n"
            + "\t<game>\n\t\t<path>./Halo 3 ODST/default.xex</path>\n\t</game>\n</gameList>\n";

        [Fact]
        public void A_file_changes_only_its_path()
        {
            int count;
            string updated = RenameRules.RenameInGamelist(
                Gamelist, new List<Rename> { new Rename { From = "tom & jerry.chd", To = "Tom & Jerry (USA).chd" } }, out count);
            Assert.Equal(1, count);
            Assert.Equal(Gamelist.Replace("./Tom &amp; Jerry.chd", "./Tom &amp; Jerry (USA).chd"), updated);
        }

        [Fact]
        public void A_folder_moves_what_is_inside_and_not_the_ones_that_start_the_same()
        {
            int count;
            string updated = RenameRules.RenameInGamelist(
                Gamelist, new List<Rename> { new Rename { From = "Halo 3", To = "Halo 3 (USA)", Folder = true } }, out count);
            Assert.Equal(1, count);
            Assert.Contains("./Halo 3 (USA)/default.xex", updated);
            Assert.Contains("./Halo 3 ODST/default.xex", updated);
        }

        [Fact]
        public void Without_the_game_nothing_changes()
        {
            int count;
            string updated = RenameRules.RenameInGamelist(
                Gamelist, new List<Rename> { new Rename { From = "Okami.chd", To = "Ookami.chd" } }, out count);
            Assert.Equal(0, count);
            Assert.Equal(Gamelist, updated);
        }

        [Fact]
        public void Parts_of_a_path()
        {
            Assert.Equal("Sub", RenameRules.ParentOf("Sub/Game.chd"));
            Assert.Equal("", RenameRules.ParentOf("Game.chd"));
            Assert.Equal("Game.chd", RenameRules.LastPart("Sub/Game.chd"));
            Assert.Equal("Sub\\Game.chd", RenameRules.ToWindows("Sub/Game.chd"));
        }
    }
}
