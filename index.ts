const isPrime = (gN: number) : boolean => {
  if (gN < 2) return false;

  const LIMIT = Math.floor(Math.sqrt(gN));

  for (let i = 2; i <= LIMIT; i++) {
    if (gN % i === 0) return false;
  }
  return true;
};


const RESULT = isPrime(23);
console.log(RESULT);
