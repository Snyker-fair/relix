using Xunit;

namespace RelixShell.Tests
{
    public class FileListTests
    {
        [Fact]
        public void The_tracks_of_a_game_do_not_use_up_the_cap()
        {
            // 600 PS1 games with 12 music tracks each: 7800 files, 600 games
            var list = new FileList(new[] { "chd", "cue" });
            for (int game = 0; game < 600; game++)
            {
                Assert.True(list.Add("Game " + game + ".cue"));
                for (int track = 1; track <= 12; track++)
                {
                    Assert.True(list.Add("Game " + game + " (Track " + track + ").bin"));
                }
            }
            Assert.Equal(600, list.Files.Count);
            Assert.False(list.Truncated);
        }

        [Fact]
        public void It_says_when_something_was_left_out()
        {
            var list = new FileList();
            for (int i = 0; i < FileList.MaxFiles; i++)
            {
                Assert.True(list.Add(i + ".chd"));
            }
            Assert.False(list.Truncated); // exactly the cap: nothing is missing
            Assert.False(list.Add("one more.chd"));
            Assert.True(list.Truncated);
            Assert.Equal(FileList.MaxFiles, list.Files.Count);
        }

        [Fact]
        public void A_file_that_is_not_a_game_does_not_truncate_a_full_list()
        {
            var list = new FileList(new[] { "chd" });
            for (int i = 0; i < FileList.MaxFiles; i++)
            {
                list.Add(i + ".chd");
            }
            Assert.True(list.Add("notes.txt"));
            Assert.False(list.Truncated);
        }

        [Fact]
        public void Extensions_work_with_or_without_the_dot_and_in_any_case()
        {
            var list = new FileList(new[] { ".png", "jpg" });
            list.Add("Sub/A.PNG");
            list.Add("B.jpg");
            list.Add("C.jpg.tmp");
            Assert.Equal(new[] { "Sub/A.PNG", "B.jpg" }, list.Files);
        }
    }
}
