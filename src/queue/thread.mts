import { StateMachine } from "../stateMachine/index.mjs"
import { processingTransitions, ProcessingStatus } from "./states.mjs"

export class Thread<T> extends StateMachine<ProcessingStatus> {
    private _attempts = 0
    private _lastArgs?: T

    public get attempts(): number {
        return this._attempts
    }

    public get lastArgs(): T | undefined {
        return this._lastArgs
    }

    constructor(public readonly processor: (args: T) => Promise<unknown>,) {
        super(processingTransitions, ProcessingStatus.IDLE)
    }

    process(args: T): void {
        this._lastArgs = args
        this._attempts++
        this.setState(ProcessingStatus.PROCESSING)

        this.processor(args)
            .then(() => {
                this.reset()
                this.setState(ProcessingStatus.IDLE)
            })
            .catch((e) => {
                console.error('[THREAD] Processing of args', args, 'failed with error', e.message)
                this.setState(ProcessingStatus.ERROR)
            })
    }

    reset(): void {
        this._attempts = 0
    }
}
