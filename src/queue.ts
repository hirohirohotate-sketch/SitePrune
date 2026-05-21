export type QueueDropPolicy = "drop_oldest" | "drop_newest";

export interface QueuedItem<T> {
  value: T;
  attempts: number;
}

export interface EventQueueOptions {
  maxSize: number;
  maxRetries: number;
  dropPolicy: QueueDropPolicy;
}

export interface EventQueueDrop<T> {
  reason: "queue_full" | "max_retries";
  item: QueuedItem<T>;
}

export class EventQueue<T> {
  private readonly items: Array<QueuedItem<T>> = [];
  private readonly maxSize: number;
  private readonly maxRetries: number;
  private readonly dropPolicy: QueueDropPolicy;

  constructor(options: EventQueueOptions) {
    this.maxSize = Math.max(1, Math.floor(options.maxSize));
    this.maxRetries = Math.max(0, Math.floor(options.maxRetries));
    this.dropPolicy = options.dropPolicy;
  }

  get length(): number {
    return this.items.length;
  }

  enqueue(value: T): Array<EventQueueDrop<T>> {
    const item = { value, attempts: 0 };

    if (this.items.length < this.maxSize) {
      this.items.push(item);
      return [];
    }

    if (this.dropPolicy === "drop_newest") {
      return [{ reason: "queue_full", item }];
    }

    const dropped = this.items.shift();
    this.items.push(item);
    return dropped ? [{ reason: "queue_full", item: dropped }] : [];
  }

  take(size: number): Array<QueuedItem<T>> {
    return this.items.splice(0, Math.max(1, Math.floor(size)));
  }

  requeueFailed(batch: Array<QueuedItem<T>>): Array<EventQueueDrop<T>> {
    const drops: Array<EventQueueDrop<T>> = [];

    for (const item of batch) {
      const next = {
        value: item.value,
        attempts: item.attempts + 1
      };

      if (next.attempts > this.maxRetries) {
        drops.push({ reason: "max_retries", item: next });
        continue;
      }

      drops.push(...this.enqueueQueued(next));
    }

    return drops;
  }

  private enqueueQueued(item: QueuedItem<T>): Array<EventQueueDrop<T>> {
    if (this.items.length < this.maxSize) {
      this.items.push(item);
      return [];
    }

    if (this.dropPolicy === "drop_newest") {
      return [{ reason: "queue_full", item }];
    }

    const dropped = this.items.shift();
    this.items.push(item);
    return dropped ? [{ reason: "queue_full", item: dropped }] : [];
  }
}
