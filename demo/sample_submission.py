"""Sample submission for the Measurement summary test assignment."""


def collect_measurements():
    measurements = []
    for index in range(1, 6):
        value = float(input(f"Measurement {index}: "))
        measurements.append(value)
    return measurements


def show_summary(measurements):
    total = sum(measurements)
    average = total / len(measurements)

    print("Measurements:", ", ".join(f"{value:g}" for value in measurements))
    print(f"Total: {total:g}")
    print(f"Average: {average:g}")
    print(f"Smallest: {min(measurements):g}")
    print(f"Largest: {max(measurements):g}")


if __name__ == "__main__":
    show_summary(collect_measurements())
