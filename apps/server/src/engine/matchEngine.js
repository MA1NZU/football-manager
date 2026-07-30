// server/src/engine/matchEngine.js

class MatchEngine {
  constructor(homeTeam, awayTeam) {
    this.homeTeam = homeTeam  // { lineup, tactics, players }
    this.awayTeam = awayTeam
    this.events = []
    this.minute = 0
    this.score = { home: 0, away: 0 }
    this.ballPosition = { x: 50, y: 50 }
    this.playerPositions = {}
  }

  simulate() {
    const frames = [] // 600 frames = 10 mins at 1 frame/second

    for (let minute = 1; minute <= 90; minute++) {
      const frame = this.simulateMinute(minute)
      frames.push(frame)
    }

    return {
      frames,
      events: this.events,
      finalScore: this.score
    }
  }

  simulateMinute(minute) {
    // Tactics influence possession probability
    const homePossessionChance = this.calculatePossessionChance()
    const possession = Math.random() < homePossessionChance ? 'home' : 'away'

    // Calculate attack vs defense
    const attackingTeam = possession === 'home' ? this.homeTeam : this.awayTeam
    const defendingTeam = possession === 'home' ? this.awayTeam : this.homeTeam

    const attackScore = this.calculateAttackScore(attackingTeam)
    const defenseScore = this.calculateDefenseScore(defendingTeam)

    // Shot chance
    const shotChance = (attackScore - defenseScore) / 100
    let event = null

    if (Math.random() < shotChance * 0.3) {
      // Attempt on goal
      if (Math.random() < shotChance * 0.4) {
        // GOAL!
        this.score[possession]++
        event = {
          type: 'GOAL',
          minute,
          team: possession,
          player: this.getRandomAttacker(attackingTeam)
        }
      } else {
        event = {
          type: 'SHOT',
          minute,
          team: possession,
          player: this.getRandomAttacker(attackingTeam)
        }
      }
    }

    // Random events (fouls, yellow cards)
    if (Math.random() < 0.05) {
      event = {
        type: Math.random() < 0.2 ? 'YELLOW_CARD' : 'FOUL',
        minute,
        team: possession === 'home' ? 'away' : 'home'
      }
    }

    if (event) this.events.push(event)

    return {
      minute,
      possession,
      ballPosition: this.updateBallPosition(possession),
      playerPositions: this.updatePlayerPositions(minute),
      score: { ...this.score },
      event
    }
  }

  calculatePossessionChance() {
    const homeMidfield = this.getAverageRating(this.homeTeam, ['CM', 'CAM'])
    const awayMidfield = this.getAverageRating(this.awayTeam, ['CM', 'CAM'])

    // Tactics modifier
    const homeTacticsBonus = this.getTacticsModifier(this.homeTeam.tactics)
    const awayTacticsBonus = this.getTacticsModifier(this.awayTeam.tactics)

    return (homeMidfield + homeTacticsBonus) /
           (homeMidfield + awayMidfield + homeTacticsBonus + awayTacticsBonus)
  }

  calculateAttackScore(team) {
    const attackRating = this.getAverageRating(team, ['ST', 'LW', 'RW', 'CAM'])
    const tacticsBonus = team.tactics.mentality === 'attacking' ? 10 : 0
    return attackRating + tacticsBonus
  }

  calculateDefenseScore(team) {
    const defenseRating = this.getAverageRating(team, ['CB', 'LB', 'RB', 'GK'])
    const tacticsBonus = team.tactics.mentality === 'defensive' ? 10 : 0
    return defenseRating + tacticsBonus
  }

  getTacticsModifier(tactics) {
    let bonus = 0
    if (tactics.pressing === 'high') bonus += 5
    if (tactics.style === 'possession') bonus += 5
    return bonus
  }

  updateBallPosition(possession) {
    // Ball drifts toward attacking half
    const targetX = possession === 'home' ? 70 : 30
    this.ballPosition.x += (targetX - this.ballPosition.x) * 0.1 + (Math.random() - 0.5) * 10
    this.ballPosition.y += (Math.random() - 0.5) * 15
    this.ballPosition.x = Math.max(5, Math.min(95, this.ballPosition.x))
    this.ballPosition.y = Math.max(5, Math.min(95, this.ballPosition.y))
    return { ...this.ballPosition }
  }

  updatePlayerPositions(minute) {
    // Players move based on formation + ball position
    // Returns array of {playerId, x, y, team}
    const positions = []
    
    ;[...this.homeTeam.players, ...this.awayTeam.players].forEach(player => {
      const baseX = player.baseX + (Math.random() - 0.5) * 5
      const baseY = player.baseY + (Math.random() - 0.5) * 5
      positions.push({
        playerId: player.id,
        team: player.team,
        x: Math.max(2, Math.min(98, baseX)),
        y: Math.max(2, Math.min(98, baseY))
      })
    })

    return positions
  }

  getAverageRating(team, positions) {
    const players = team.players.filter(p => positions.includes(p.position))
    if (!players.length) return 50
    return players.reduce((sum, p) => sum + p.overall_rating, 0) / players.length
  }

  getRandomAttacker(team) {
    const attackers = team.players.filter(p =>
      ['ST', 'LW', 'RW', 'CAM'].includes(p.position)
    )
    return attackers[Math.floor(Math.random() * attackers.length)]
  }
}

module.exports = MatchEngine
