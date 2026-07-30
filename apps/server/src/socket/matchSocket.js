// server/src/socket/matchSocket.js

const matchRooms = new Map()

module.exports = (io) => {
  io.on('connection', (socket) => {

    // Manager joins match room
    socket.on('join_match', ({ fixtureId, managerId }) => {
      socket.join(`match_${fixtureId}`)
      console.log(`Manager ${managerId} joined match ${fixtureId}`)
    })

    // Broadcast match frame every ~6.6 seconds (10min / 90 frames)
    socket.on('start_match_broadcast', ({ fixtureId, frames }) => {
      let frameIndex = 0
      const interval = setInterval(() => {
        if (frameIndex >= frames.length) {
          clearInterval(interval)
          io.to(`match_${fixtureId}`).emit('match_ended', {
            fixtureId,
            finalScore: frames[frames.length - 1].score
          })
          return
        }

        io.to(`match_${fixtureId}`).emit('match_frame', {
          frame: frames[frameIndex],
          progress: (frameIndex / frames.length) * 100
        })

        frameIndex++
      }, 6667) // ~6.7 seconds per minute = 10 minute match
    })

    // Chat during match
    socket.on('match_chat', ({ fixtureId, message, username }) => {
      io.to(`match_${fixtureId}`).emit('chat_message', {
        username,
        message,
        timestamp: Date.now()
      })
    })
  })
}
