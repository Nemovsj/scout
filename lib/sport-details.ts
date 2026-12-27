/**
 * Position and stat hints per sport. They power the datalists in Edit profile
 * so a basketball player sees "Guard" and "PPG" while a swimmer sees strokes
 * and race times. The fields stay free-text where a sport has local terms.
 */
type SportHints = { positions: string[]; stats: string[] };

const HINTS: Record<string, SportHints> = {
  basketball: {
    positions: [
      "Point Guard",
      "Shooting Guard",
      "Small Forward",
      "Power Forward",
      "Center",
      "Guard",
      "Forward",
    ],
    stats: ["PPG", "RPG", "APG", "SPG", "BPG", "FG%", "3P%"],
  },
  soccer: {
    positions: [
      "Goalkeeper",
      "Center Back",
      "Fullback",
      "Defensive Midfielder",
      "Midfielder",
      "Winger",
      "Striker",
      "Forward",
    ],
    stats: ["Goals", "Assists", "Appearances", "Clean Sheets", "Minutes"],
  },
  football: {
    positions: [
      "Quarterback",
      "Running Back",
      "Wide Receiver",
      "Tight End",
      "Offensive Line",
      "Defensive Line",
      "Linebacker",
      "Cornerback",
      "Safety",
      "Kicker",
    ],
    stats: ["Passing Yards", "Rushing Yards", "Receiving Yards", "Touchdowns", "Tackles", "Sacks"],
  },
  baseball: {
    positions: [
      "Pitcher",
      "Catcher",
      "First Base",
      "Second Base",
      "Shortstop",
      "Third Base",
      "Outfield",
      "Designated Hitter",
    ],
    stats: ["Batting Average", "Home Runs", "RBIs", "ERA", "Strikeouts", "Stolen Bases"],
  },
  softball: {
    positions: ["Pitcher", "Catcher", "Infield", "Outfield", "Utility"],
    stats: ["Batting Average", "Home Runs", "RBIs", "ERA", "Strikeouts"],
  },
  "track and field": {
    positions: ["Sprinter", "Distance Runner", "Hurdler", "Jumper", "Thrower", "Relay"],
    stats: ["100m", "400m", "1600m", "Long Jump", "Shot Put", "Personal Record"],
  },
  swimming: {
    positions: ["Freestyle", "Backstroke", "Breaststroke", "Butterfly", "Individual Medley", "Relay"],
    stats: ["50 Free", "100 Free", "100 Fly", "200 IM", "Best Time"],
  },
  tennis: {
    positions: ["Singles", "Doubles", "Baseline Player", "Serve and Volley"],
    stats: ["Win Rate", "Aces", "Wins", "National Ranking"],
  },
  volleyball: {
    positions: ["Setter", "Outside Hitter", "Middle Blocker", "Opposite", "Libero", "Defensive Specialist"],
    stats: ["Kills", "Digs", "Blocks", "Aces", "Assists"],
  },
  lacrosse: {
    positions: ["Attack", "Midfield", "Defense", "Goalie", "Face-off"],
    stats: ["Goals", "Assists", "Ground Balls", "Saves", "Points"],
  },
  wrestling: {
    positions: ["Flyweight", "Featherweight", "Middleweight", "Light Heavyweight", "Heavyweight"],
    stats: ["Wins", "Pins", "State Placing", "Record"],
  },
  golf: {
    positions: ["Scorer", "Team Captain"],
    stats: ["Scoring Average", "Tournament Wins", "Low Round"],
  },
  "ice hockey": {
    positions: ["Goalie", "Defense", "Left Wing", "Center", "Right Wing"],
    stats: ["Goals", "Assists", "Points", "Saves", "Save %"],
  },
  gymnastics: {
    positions: ["All-Around", "Vault", "Bars", "Beam", "Floor", "Rings"],
    stats: ["All-Around Score", "Vault", "Floor", "Team Titles"],
  },
  "cross country": {
    positions: ["Distance Runner", "Team Captain"],
    stats: ["5K Time", "3 Mile Time", "Personal Record", "Team Placing"],
  },
};

export function sportHints(sport: string | undefined): SportHints {
  const key = (sport ?? "").trim().toLowerCase();
  return HINTS[key] ?? { positions: [], stats: ["Points", "Assists", "Wins", "Personal Record"] };
}

export const STAFF_SKILLS: Record<string, string[]> = {
  coach: ["Player development", "Offense", "Defense", "Recruiting", "Strength and conditioning", "Film review"],
  trainer: ["Strength", "Speed and agility", "Mobility", "Return to sport", "Nutrition", "Conditioning"],
  scout: ["Talent evaluation", "Film analysis", "High school recruiting", "Transfer portal", "Regional scouting"],
};
