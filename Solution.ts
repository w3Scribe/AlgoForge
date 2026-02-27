function findDuplicateFn(iArr: number[]): number[]  {
  if (iArr.length < 2)
    throw new Error("Input Must contain at least 2 or more numbers.");

  const freqCounts = new Map<number, number>();
  const duplicates = [];

  for (const NUM of iArr) {
    const currentCount = freqCounts.get(NUM) || 0;
    freqCounts.set(NUM, currentCount + 1);

    if (currentCount > 0 && freqCounts.has(NUM)) {
      duplicates.push(NUM);
    }
  }

  return duplicates;
}

console.log(findDuplicateFn([2, 3, 1]));
