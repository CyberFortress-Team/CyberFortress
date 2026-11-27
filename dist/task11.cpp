#include <iostream>
#include <fstream>
using namespace std;

int main() {
    fstream file;
    file.open("student.txt", ios::out);

    if (file.is_open()) {
        file << "Student Name: Munazza ali\n";
        file << "Roll Number: 260555\n";
        file << "Department: Cyber security\n";
        
        file.close();
        cout << "File written successfully" << endl;
    } else {
        cout << "Error opening file!" << endl;
    }

    return 0;
}