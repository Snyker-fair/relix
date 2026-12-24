using System;
using Xunit;

namespace RelixShell.Tests
{
    public class RecoveryLimitTests
    {
        private static readonly DateTimeOffset Start = new DateTimeOffset(2026, 12, 1, 20, 0, 0, TimeSpan.Zero);

        [Fact]
        public void It_stops_after_too_many_crashes_in_a_row()
        {
            var limit = new RecoveryLimit(3, TimeSpan.FromMinutes(1));
            Assert.True(limit.TryAgain(Start));
            Assert.True(limit.TryAgain(Start.AddSeconds(5)));
            Assert.True(limit.TryAgain(Start.AddSeconds(10)));
            Assert.False(limit.TryAgain(Start.AddSeconds(15)));
        }

        [Fact]
        public void A_crash_now_and_then_always_recovers()
        {
            var limit = new RecoveryLimit(3, TimeSpan.FromMinutes(1));
            for (int i = 0; i < 20; i++)
            {
                Assert.True(limit.TryAgain(Start.AddMinutes(i)));
            }
        }

        [Fact]
        public void Trying_again_by_hand_starts_from_zero()
        {
            var limit = new RecoveryLimit(1, TimeSpan.FromMinutes(1));
            Assert.True(limit.TryAgain(Start));
            Assert.False(limit.TryAgain(Start));
            limit.Reset();
            Assert.True(limit.TryAgain(Start));
        }
    }
}
