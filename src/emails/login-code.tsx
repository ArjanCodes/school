import {
  Body,
  Container,
  Head,
  Heading,
  Html,
  Img,
  Link,
  Preview,
  Section,
  Tailwind,
  Text,
} from "react-email";
import { config } from "@/config";
import { emailTailwindConfig } from "@/lib/email-theme";

interface LoginCodeMailProps {
  code: string;
}

const LoginCodeMail = ({ code }: LoginCodeMailProps) => (
  <Tailwind config={emailTailwindConfig}>
    <Html>
      <Head />
      <Preview>Your login code for {config.name}</Preview>
      <Body className="text-center font-sans">
        <Container className="mx-auto mt-5 w-full max-w-md rounded-lg border border-solid border-gray-100 bg-white p-[20px]">
          <Section>
            <Img
              src={`${config.url}/logo-light.png`}
              alt="ArjanCodes"
              width={160}
              className="mx-auto"
            />
          </Section>
          <Heading className="text-center">Your login code</Heading>
          <Text className="text-center text-base">
            Enter this code on the login page. It works once and expires in 15
            minutes.
          </Text>
          <Section className="mx-auto my-4 w-full max-w-xs rounded-md bg-gray-100">
            <Heading className="mx-auto inline-block w-full py-2 text-center tracking-widest text-black">
              {code}
            </Heading>
          </Section>
          <Text className="text-center text-gray-700">
            Didn't try to log in? You can ignore this email.
          </Text>
          <Section className="pt-4">
            <Text className="m-0 px-8 text-center text-gray-700">
              Questions? Contact{" "}
              <Link
                href={`mailto:${config.email.support}`}
                className="text-primary underline"
              >
                {config.email.support}
              </Link>
            </Text>
          </Section>
        </Container>
      </Body>
    </Html>
  </Tailwind>
);

LoginCodeMail.PreviewProps = { code: "7KQ2M9XP" };

export default LoginCodeMail;
