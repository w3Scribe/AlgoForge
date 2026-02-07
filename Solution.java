import java.util.ArrayList;
import java.util.Scanner;

class app {

  public static void main(String[] args) {
    Scanner scanner = new Scanner(System.in);
    ArrayList<String> list = new ArrayList<>();

    while (true) {
      System.out.print("Enter a string (or 'exit' to quit): ");
      String input = scanner.nextLine();

      if (input.equalsIgnoreCase("exit")) {
        break;
      }

      list.add(input);
    }

    System.out.println("You entered the following strings:");
    for (String str : list) {
      System.out.println(str);
    }

    scanner.close();
  }
}
