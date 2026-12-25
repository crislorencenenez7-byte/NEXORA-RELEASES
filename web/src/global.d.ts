// The Android bridge. The engine functions match what Studio's PlayMode expects.
declare global {
  interface Window {
    NexoraAndroid?: {
      syncScene?: (records: string) => string
      runLuau?: (source: string) => string
      play?: (command: string) => string
      loadWorld?: (data: string) => boolean
      setPlaying?: (playing: boolean) => void
    }
  }
}
export {}
