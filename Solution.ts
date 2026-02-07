function FindDuplicates(InputArray: number[]): number[] {
  const Storage = new Map<number, number>();
  const Result: number[] = [];

  for (const NUM of InputArray) {
    if (Storage.has(NUM)) {
      Storage.set(NUM, Storage.get(NUM) ?? 0 + 1);
    } else {
      Storage.set(NUM, 1);
    }
  }

  for (const [num, count] of Storage) {
    if (count > 1) {
      Result.push(num);
    }
  }

  return Result;
}

const Input = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 2, 3];
const Result = FindDuplicates(Input);

console.log(Result);