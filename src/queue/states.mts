export enum ProcessingStatus {
    IDLE = 'IDLE',
    PROCESSING = 'PROCESSING',
    ERROR = 'ERROR',
}

export const processingTransitions = new Map([
    [ProcessingStatus.IDLE, [ProcessingStatus.PROCESSING]],
    [ProcessingStatus.PROCESSING, [ProcessingStatus.IDLE, ProcessingStatus.ERROR]],
    [ProcessingStatus.ERROR, [ProcessingStatus.PROCESSING, ProcessingStatus.IDLE]],
])
