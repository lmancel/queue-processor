import { StateMachine } from "../stateMachine/index.mjs"
import { processingTransitions, ProcessingStatus } from "./states.mjs"
import { Thread } from "./thread.mjs"

export class QueueProcessor<T> extends StateMachine<ProcessingStatus> {
  private threads = new Set<Thread<T>>()
  private _lastError?: Error

  public get lastError(): Error | undefined {
    return this._lastError
  }

  constructor(
    processor: (args: T) => Promise<unknown>,
    private argsList: T[],
    public parallelDownloads: number,
    public maxAttempts = 5,
  ) {
    super(processingTransitions, ProcessingStatus.IDLE)
    
    for (let i = 0; i < this.parallelDownloads; i++) {
      const thread = this.initThread(processor)
      this.threads.add(thread)
    }
  }

  private threadProcess(thread: Thread<T>): void {
    if (thread.currentState === ProcessingStatus.PROCESSING || this.currentState === ProcessingStatus.ERROR) {
      console.debug('ABORT THREAD PROCESSING', thread.currentState === ProcessingStatus.PROCESSING, this.currentState === ProcessingStatus.ERROR)
      return
    }
    const nextArgs = this.argsList.shift()

    if (nextArgs) {
      thread.process(nextArgs)
    } else {
      this.setState(ProcessingStatus.IDLE)
    }
  }

  private initThread(processor: (args: T) => Promise<unknown>): Thread<T> {
    const thread = new Thread<T>(processor)

    thread.onEnterState(ProcessingStatus.ERROR, () => {
      const lastArgs = thread.lastArgs
      console.warn('Error in thread for url', lastArgs)
      if (lastArgs) {
        if (thread.attempts < this.maxAttempts) {
          console.debug('Will retry')
          this.argsList.unshift(lastArgs)
          this.threadProcess(thread)
        } else {
          this._lastError = Error(`Url ${lastArgs} failed too many times`)
          console.debug('Fatal error', this._lastError)
          this.setState(ProcessingStatus.ERROR)
        }
      }
    })

    thread.onEnterState(ProcessingStatus.IDLE, () => {
      this.threadProcess(thread)
    })
    return thread
  }

  start(): void {
    this.setState(ProcessingStatus.PROCESSING)
    this.threads.forEach(thread => this.threadProcess(thread))
  }

  add(args: T) {

  }
}
