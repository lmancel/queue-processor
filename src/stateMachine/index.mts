import EventEmitter from 'events'

type StateChangeCallback<T> = (from: T, to: T) => unknown

enum TransitionAction {
  LEAVE,
  ENTER,
  ALL,
}

type TransitionListeners<T> = Map<T, Set<StateChangeCallback<T>>>

export class StateMachine<T> extends EventEmitter {
  private transitionListeners = new Map<TransitionAction, TransitionListeners<T>>()

  public get currentState(): T {
    return this._currentState
  }
  private set currentState(to: T) {
    const from = this._currentState
    this._currentState = to

    if (from !== to) {
      this.transitionListeners.get(TransitionAction.LEAVE)?.get(from)?.forEach(callback => callback(from, to))
      this.transitionListeners.get(TransitionAction.ENTER)?.get(to)?.forEach(callback => callback(from, to))
    }
  }

  constructor(
    private transitions: Map<T, T[]>,
    private _currentState: T,
  ) {
    super()
  }

  private makeOn(action: TransitionAction) {
    return (state: T, callback: StateChangeCallback<T>) => {
      const currentListeners = this.transitionListeners.get(action) ?? new Map<T, Set<StateChangeCallback<T>>>()
      const callbacks = currentListeners.get(state) ?? new Set()
      
      if (!callbacks.has(callback)) {
        callbacks.add(callback)
      }
      
      currentListeners.set(state, callbacks)
      this.transitionListeners.set(action, currentListeners)
    }
  }

  private makeOff(action: TransitionAction) {
    return (state: T, callback: StateChangeCallback<T>) => {
      const currentListeners = this.transitionListeners.get(action)

      if (!currentListeners) {
        return
      }
      const callbacks = currentListeners.get(state) ?? new Set()
      callbacks.delete(callback)

      if (callbacks.size === 0) {
        currentListeners.delete(state)
      } else {
        currentListeners.set(state, callbacks)
      }
      
      if (currentListeners.size === 0) {
        this.transitionListeners.delete(action)
      } else {
        this.transitionListeners.set(action, currentListeners)
      }
    }
  }

  isTransitionValid(to: T): boolean {
    return this.transitions.get(this._currentState)?.includes(to) ?? false
  }

  setState(to: T) {
    if (!this.isTransitionValid(to)) {
      throw Error(`Invalid transition from ${this._currentState} to ${to}`)
    }
    this.currentState = to
  }

  onEnterState = this.makeOn(TransitionAction.ENTER)
  onLeaveState = this.makeOn(TransitionAction.LEAVE)
  offEnterState = this.makeOff(TransitionAction.ENTER)
  offLeaveState = this.makeOff(TransitionAction.LEAVE)

  clearListeners(): void {
      this.transitionListeners.clear()
  }
}
