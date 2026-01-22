/*
  check if a given number is prime or not
  @param gN - The number to check for primality
  @returns boolean - true if the number is prime, false otherwise
*/

const isPrime = (gN: number): boolean => {
  if (gN < 2) return false;

  const LIMIT = Math.floor(Math.sqrt(gN));

  for (let i = 2; i <= LIMIT; i++) {
    if (gN % i === 0) return false;
  }
  return true;
};


const RESULT = isPrime(23);
console.log(RESULT);
