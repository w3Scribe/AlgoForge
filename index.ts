const isPrime = (num: number): boolean => {
  if (num < 2) return false;
  
  const Limit = Math.sqrt(num);
  
  for (let i = 2; i <= Limit; i++) {
    if (num % i === 0) return false;
  }
  return true;
};

const RESULT = isPrime(37);
console.log(RESULT);
