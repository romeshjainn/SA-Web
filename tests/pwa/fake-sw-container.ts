export class FakeWorker extends EventTarget {
  state: ServiceWorkerState;
  messages: unknown[] = [];
  constructor(
    public scriptURL: string,
    state: ServiceWorkerState = "activated",
  ) {
    super();
    this.state = state;
  }
  postMessage(message: unknown) {
    this.messages.push(message);
  }
  setState(state: ServiceWorkerState) {
    this.state = state;
    this.dispatchEvent(new Event("statechange"));
  }
}

export class FakeRegistration extends EventTarget {
  active: FakeWorker | null = null;
  waiting: FakeWorker | null = null;
  installing: FakeWorker | null = null;
  unregistered = false;
  unregister = async () => {
    this.unregistered = true;
    return true;
  };
}

export class FakeContainer extends EventTarget {
  controller: FakeWorker | null = null;
  registrations: FakeRegistration[] = [];
  registerCalls: Array<{ url: string; options: RegistrationOptions | undefined }> = [];
  nextRegistration = new FakeRegistration();
  ready: Promise<FakeRegistration>;
  private resolveReady!: (registration: FakeRegistration) => void;

  constructor() {
    super();
    this.ready = new Promise((resolve) => {
      this.resolveReady = resolve;
    });
  }

  async register(url: string, options?: RegistrationOptions) {
    this.registerCalls.push({ url, options });
    const registration = this.nextRegistration;
    if (!registration.active) registration.active = new FakeWorker(new URL(url, "https://vault.example").href);
    if (!this.registrations.includes(registration)) this.registrations.push(registration);
    this.resolveReady(registration);
    return registration;
  }

  async getRegistrations() {
    return this.registrations.filter((registration) => !registration.unregistered);
  }
}

export function installFakeContainer(): FakeContainer {
  const container = new FakeContainer();
  Object.defineProperty(navigator, "serviceWorker", { value: container, configurable: true });
  return container;
}

export function removeFakeContainer() {
  Reflect.deleteProperty(navigator, "serviceWorker");
}

export class FakeCaches {
  names = new Set<string>();
  async keys() {
    return [...this.names];
  }
  async delete(name: string) {
    return this.names.delete(name);
  }
}
