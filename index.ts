function isPrime(num: number) {
  if (!Number.isInteger(num) || num < 2) return false;
  if (num === 2 || num === 3) return true;
  if (num % 2 === 0 || num % 3 === 0) return false;

  return true;
}

const result = isPrime(37);
console.log(result);
