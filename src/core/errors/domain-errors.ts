export class DomainError extends Error {
  readonly code: string;
  readonly statusCode: number;

  constructor(message: string, code: string, statusCode: number) {
    super(message);
    this.name = new.target.name;
    this.code = code;
    this.statusCode = statusCode;
    Object.setPrototypeOf(this, new.target.prototype);
  }
}

export class UnauthorizedError extends DomainError {
  constructor(message = "Bu işlem için oturum açmanız gerekiyor.") {
    super(message, "UNAUTHORIZED", 401);
  }
}

export class ForbiddenError extends DomainError {
  constructor(message = "Bu kaynağa erişim yetkiniz bulunmuyor.") {
    super(message, "FORBIDDEN", 403);
  }
}

export class NotFoundError extends DomainError {
  constructor(message = "Aradığınız kayıt bulunamadı.") {
    super(message, "NOT_FOUND", 404);
  }
}

export class ConflictError extends DomainError {
  constructor(message = "Bu kayıt veya benzersiz adres zaten kullanılıyor.") {
    super(message, "CONFLICT", 409);
  }
}

export class QuotaExceededError extends DomainError {
  constructor(message = "Mevcut planınızdaki restoran limitine ulaştınız.") {
    super(message, "QUOTA_EXCEEDED", 403);
  }
}

export class ValidationError extends DomainError {
  readonly fieldErrors?: Record<string, string[]>;

  constructor(
    message = "Lütfen form alanlarını kontrol edin.",
    fieldErrors?: Record<string, string[]>,
  ) {
    super(message, "VALIDATION_ERROR", 400);
    this.fieldErrors = fieldErrors;
  }
}
