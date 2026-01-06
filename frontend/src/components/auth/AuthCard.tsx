import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "../ui/card";

export function AuthCard(props: { title: string; description: string; children: React.ReactNode }) {
  return (
    <Card className="w-full max-w-md">
      <CardHeader>
        <CardTitle>{props.title}</CardTitle>
        <CardDescription>{props.description}</CardDescription>
      </CardHeader>
      <CardContent>{props.children}</CardContent>
    </Card>
  );
}
