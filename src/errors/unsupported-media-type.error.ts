export class UnsupportedMediaTypeError extends Error {
  constructor() {
    super("A JSON request body is required.");
    this.name = "UnsupportedMediaTypeError";
  }
}
