const SecondLargest = (list: number[]): number => {
  const ListLength = list.length;

  if (ListLength < 2) {
    throw new Error("List must contain at least two elements");
  }

  const SortedList = list.sort((a, b) => a - b);
  const LargestValue = SortedList[ListLength - 1]!;

  for (let i = ListLength - 1; i >= 0; i--) {
    const currentValue = SortedList[i]!;

    if (currentValue < LargestValue) {
      return currentValue;
    }
  }

  throw new Error("All elements in the list are identical");
};


const RESULT = SecondLargest([10, 10, 10,]);
console.log(RESULT);
