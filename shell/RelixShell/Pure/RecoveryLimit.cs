using System;
using System.Collections.Generic;

namespace RelixShell
{
    /// <summary>
    /// How many times in a row the interface can be loaded again after a crash. If it
    /// crashes drawing the same thing every time, loading it again never ends: after
    /// a few, Relix stops and says so.
    /// </summary>
    internal sealed class RecoveryLimit
    {
        private readonly int max;
        private readonly TimeSpan window;
        private readonly Queue<DateTimeOffset> recent = new Queue<DateTimeOffset>();

        public RecoveryLimit(int max, TimeSpan window)
        {
            this.max = max;
            this.window = window;
        }

        /// <summary>True if it can be loaded again now (and it counts); false if it already was too many times.</summary>
        public bool TryAgain(DateTimeOffset now)
        {
            while (recent.Count > 0 && now - recent.Peek() > window)
            {
                recent.Dequeue();
            }
            if (recent.Count >= max)
            {
                return false;
            }
            recent.Enqueue(now);
            return true;
        }

        /// <summary>The player asked to try again: it starts from zero.</summary>
        public void Reset()
        {
            recent.Clear();
        }
    }
}
